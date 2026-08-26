const fs = require('fs');

const materialsTabCode = `
function MaterialsTab({ subjectId }: { subjectId: number }) {
  const [items, setItems] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [filter, setFilter] = useState<'All' | 'Documents' | 'Images' | 'Links' | 'Videos'>('All');
  
  // Vault state
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  // Resource state
  const [newResource, setNewResource] = useState({ title: "", url: "" });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [resourceToDelete, setResourceToDelete] = useState<number | null>(null);

  useEffect(() => {
    fetch(\`/api/vault/\${subjectId}\`)
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch(console.error);
      
    fetch(\`/api/resources/\${subjectId}\`)
      .then((res) => res.json())
      .then((data) => setResources(data))
      .catch(console.error);
  }, [subjectId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append("subject_id", subjectId.toString());
    formData.append("title", file.name);
    formData.append("file", file);
    try {
      const res = await fetch("/api/vault", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const newItem = await res.json();
        setItems([newItem, ...items]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    try {
      await fetch(\`/api/vault/\${itemToDelete}\`, { method: "DELETE" });
      setItems(items.filter((i) => i.id !== itemToDelete));
    } catch (err) {
      console.error(err);
    } finally {
      setItemToDelete(null);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResource.title || !newResource.url) return;
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject_id: subjectId, ...newResource }),
      });
      if (res.ok) {
        const added = await res.json();
        setResources([...resources, added]);
        setNewResource({ title: "", url: "" });
        setIsAddModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteResource = async () => {
    if (!resourceToDelete) return;
    try {
      await fetch(\`/api/resources/\${resourceToDelete}\`, { method: "DELETE" });
      setResources(resources.filter((r) => r.id !== resourceToDelete));
    } catch (err) {
      console.error(err);
    } finally {
      setResourceToDelete(null);
    }
  };

  // Combine items and resources
  const combinedMaterials = [
    ...items.map(item => ({ ...item, _type: 'file', date: item.created_at || new Date().toISOString() })),
    ...resources.map(res => ({ ...res, _type: 'link', date: res.created_at || new Date().toISOString() }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredMaterials = combinedMaterials.filter(mat => {
    const matchesSearch = mat.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (mat._type === 'link' && mat.url?.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;
    
    if (filter === 'All') return true;
    if (filter === 'Documents') return mat._type === 'file' && (mat.file_type?.includes('pdf') || mat.file_type?.includes('document'));
    if (filter === 'Images') return mat._type === 'file' && mat.file_type?.includes('image');
    if (filter === 'Links') return mat._type === 'link' && (!mat.url?.includes('youtube.com') && !mat.url?.includes('youtu.be'));
    if (filter === 'Videos') return mat._type === 'link' && (mat.url?.includes('youtube.com') || mat.url?.includes('youtu.be'));
    
    return true;
  });

  return (
    <div className="animate-[fadeIn_0.25s_ease-out] flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-slate-400 text-[18px] group-focus-within:text-orange-500 transition-colors">
              search
            </span>
          </div>
          <input
            type="text"
            placeholder="Search materials..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-slate-200 rounded-full text-[14px] focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all bg-white hover:border-slate-300 shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUpload}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">{isUploading ? "sync" : "upload"}</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            {isUploading ? "Uploading..." : "Upload File"}
          </Button>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add_link</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Link
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 text-left">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
          {['All', 'Documents', 'Images', 'Links', 'Videos'].map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f as any)}
              className={\`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
                filter === f
                  ? 'text-white border-transparent shadow-md shadow-orange-500/10'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
              }\`}
              style={filter === f ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[17px]">
                {f === 'All' ? 'dataset' : f === 'Documents' ? 'description' : f === 'Images' ? 'image' : f === 'Links' ? 'link' : 'smart_display'}
              </span>
              {f}
              {f === 'All' && (
                <span className={\`w-4 h-4 rounded-full flex items-center justify-center text-xs sm:text-xs font-black transition-colors shrink-0 \${filter === 'All' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-500'}\`} style={filter === 'All' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}>
                  {combinedMaterials.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {filteredMaterials.length > 0 ? (
          filteredMaterials.map((mat) => (
            <div
              key={\`\${mat._type}-\${mat.id}\`}
              className="bg-white border text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-default shadow-sm hover-lift relative hover:border-orange-200/80 transition-all duration-300 border-slate-200"
            >
              <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0">
                <div className={\`w-9 h-9 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center shadow-sm shrink-0 transition-transform duration-300 group-hover:scale-105 \${mat._type === 'file' ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-orange-100 bg-orange-50/60 text-orange-600'}\`}>
                  <span className="material-symbols-outlined text-[16px] sm:text-[20px] block">
                    {mat._type === 'file' 
                      ? (mat.file_type?.includes("pdf") ? "picture_as_pdf" : mat.file_type?.includes("image") ? "image" : "insert_drive_file")
                      : "link"
                    }
                  </span>
                </div>
                <div className="flex-1 min-w-0 pt-0.5 sm:pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
                    <h4
                      className={\`text-[14px] sm:text-[15px] font-black leading-snug tracking-tight text-slate-900 transition-colors duration-200 truncate \${mat._type === 'link' ? 'group-hover:text-orange-600' : 'group-hover:text-orange-500'}\`}
                      title={mat.title}
                    >
                      {mat.title}
                    </h4>
                  </div>
                  {mat._type === 'file' ? (
                    <p className="text-xs sm:text-xs font-semibold leading-relaxed text-slate-400 uppercase tracking-wider line-clamp-1">
                      {mat.file_type || "File"}
                    </p>
                  ) : (
                    <a
                      href={mat.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-xs font-semibold leading-relaxed text-slate-400 hover:text-orange-600 hover:underline truncate block line-clamp-1"
                    >
                      {mat.url}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200 lg:w-auto w-full font-sans">
                <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
                  <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-slate-400">calendar_today</span>
                      Added {formatAppDate(mat.date)}
                    </span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
                      <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">
                        {mat._type === 'file' ? 'sd_storage' : 'link'}
                      </span>
                      {mat._type === 'file' ? 'Archived' : 'External Link'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-auto lg:ml-0">
                  <a
                    href={mat._type === 'file' ? mat.file_url : mat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-7.5 px-3.5 flex items-center justify-center border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-black rounded-full text-xs sm:text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-xs"
                  >
                    {mat._type === 'file' ? 'Download' : 'Open Link'}
                  </a>
                  <div className="relative shrink-0">
                    <button
                      onClick={() => mat._type === 'file' ? setItemToDelete(mat.id) : setResourceToDelete(mat.id)}
                      className="w-7.5 h-7.5 rounded-full flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all border border-transparent hover:border-red-100 active:scale-95 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg sm:text-xl block">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            icon="folder_open"
            title="Materials is empty"
            description="Upload past papers, documents, or add important links like Zoom meetings."
            actionLabel="Add Link"
            onAction={() => setIsAddModalOpen(true)}
          />
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={itemToDelete !== null}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDeleteItem}
        title="Delete File"
        message="Are you sure you want to delete this file? This action cannot be undone."
      />

      <ConfirmDeleteModal
        isOpen={resourceToDelete !== null}
        onClose={() => setResourceToDelete(null)}
        onConfirm={handleDeleteResource}
        title="Delete Resource"
        message="Are you sure you want to delete this link? This action cannot be undone."
      />

      {isAddModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-[scaleIn_0.15s_ease-out]">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Add Resource Link</h2>
                <button 
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
                >
                  <span className="material-symbols-outlined text-xl block">close</span>
                </button>
              </div>
              
              <form onSubmit={handleAddResource} className="p-6 overflow-y-auto">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Resource Title</label>
                    <input 
                      type="text" 
                      value={newResource.title}
                      onChange={(e) => setNewResource({...newResource, title: e.target.value})}
                      required
                      placeholder="e.g. Zoom Link"
                      className="w-full p-3 border-2 border-slate-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">URL</label>
                    <input 
                      type="url" 
                      value={newResource.url}
                      onChange={(e) => setNewResource({...newResource, url: e.target.value})}
                      required
                      placeholder="https://..."
                      className="w-full p-3 border-2 border-slate-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all font-semibold outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 mt-6 border-t border-slate-100">
                  <Button 
                    type="button" 
                    variant="secondary"
                    onClick={() => setIsAddModalOpen(false)}
                    className="!px-6"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    className="!px-6"
                  >
                    Add Link
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
`;

let source = fs.readFileSync('src/components/SubjectDetail.tsx', 'utf8');

// Replace VaultTab and ResourcesTab completely with MaterialsTab
// We will just drop VaultTab and ResourcesTab and append MaterialsTab at the end (or replace VaultTab with it).
const vaultIndex = source.indexOf('function VaultTab');
const resourcesIndex = source.indexOf('function ResourcesTab');

if (vaultIndex !== -1 && resourcesIndex !== -1) {
  // We can just truncate the file from vaultIndex and append the new tab
  source = source.slice(0, vaultIndex) + materialsTabCode;
  fs.writeFileSync('src/components/SubjectDetail.tsx', source);
  console.log("Successfully replaced VaultTab and ResourcesTab with MaterialsTab.");
} else {
  console.log("Could not find VaultTab or ResourcesTab");
}
