const fs = require('fs');

function updateQuizzes() {
  let content = fs.readFileSync('src/components/Quizzes.tsx', 'utf8');

  const startPattern = '      {/* Advanced fully functional Search & Sort row */}';
  const startIdx = content.indexOf(startPattern);
  if (startIdx === -1) { console.error('Start index not found'); return; }
  
  const completedQuizzesLengthPattern = '{completedQuizzes.length}';
  const completedQuizzesLengthIdx = content.indexOf(completedQuizzesLengthPattern, startIdx);
  if (completedQuizzesLengthIdx === -1) { console.error('completed pattern not found'); return; }
  
  let endIdx = content.indexOf('</button>', completedQuizzesLengthIdx);
  if (endIdx === -1) return;
  
  const tabsDivEndIdx = content.indexOf('</div>\n      </div>', endIdx);
  if (tabsDivEndIdx === -1) { console.error('End of tabs not found'); return; }
  
  const replacementHTML = `      {/* Dynamic horizontally scrollable Subject Filter Chips */}
      {!subjectId && (
        <div className="relative w-full overflow-hidden">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar relative w-full whitespace-nowrap">
            <button 
              onClick={() => setSelectedSubject(null)}
              className={\`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
                selectedSubject === null 
                  ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                  : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800 hover:bg-slate-50'
              }\`}
              style={selectedSubject === null ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0">apps</span>
              <span>All Subjects</span>
            </button>
            {Object.values(subjects)
              .filter((sub: any) => !subjectId || sub.id === subjectId)
              .map((subject: any) => {
                const isActive = selectedSubject === subject.id || subjectId === subject.id;
                return (
                  <button 
                    key={subject.id} 
                    onClick={() => setSelectedSubject(subject.id)}
                    title={subject.name}
                    className={\`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
                      isActive
                        ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                        : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800 hover:bg-slate-50'
                    }\`}
                    style={isActive ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
                  >
                    <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0" style={{ color: isActive ? '#ffffff' : undefined }}>{subject.icon}</span>
                    <span className="max-w-[124px] truncate block" style={{ color: isActive ? '#ffffff' : undefined }}>{subject.name}</span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Advanced fully functional Search & Sort row */}
      <div className="flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 w-full max-w-xl">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search quizzes..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Quiz
          </Button>
        </div>
      </div>

      {/* Tabs Row with Badge Counts & Sort UI Indicator */}
      <div className="flex flex-col gap-3 text-left">
        {/* Pill-Style Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
          <button 
            type="button"
            onClick={() => setFilter('All')}
            className={\`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
              filter === 'All' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }\`}
            style={filter === 'All' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">dataset</span>
            All
            <span 
              className={\`w-4 h-4 rounded-full flex items-center justify-center text-[8px] sm:text-[10px] font-black transition-colors shrink-0 \${
                filter === 'All' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }\`}
              style={filter === 'All' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {sortedAndFiltered.length}
            </span>
          </button>
          
          <button 
            type="button"
            onClick={() => setFilter('Pending')}
            className={\`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
              filter === 'Pending' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }\`}
            style={filter === 'Pending' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">pending_actions</span>
            Pending
            <span 
              className={\`w-4 h-4 rounded-full flex items-center justify-center text-[8px] sm:text-[10px] font-black transition-colors shrink-0 \${
                filter === 'Pending' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }\`}
              style={filter === 'Pending' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {pendingQuizzes.length}
            </span>
          </button>
          
          <button 
            type="button"
            onClick={() => setFilter('Completed')}
            className={\`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 \${
              filter === 'Completed' 
                ? 'text-white border-transparent shadow-md shadow-orange-500/10' 
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-805 hover:bg-slate-50 hover:border-slate-300 shadow-xs'
            }\`}
            style={filter === 'Completed' ? { backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)' } : {}}
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[17px]">done_all</span>
            Completed
            <span 
              className={\`w-4 h-4 rounded-full flex items-center justify-center text-[8px] sm:text-[10px] font-black transition-colors shrink-0 \${
                filter === 'Completed' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-505'
              }\`}
              style={filter === 'Completed' ? { color: '#ffffff', backgroundColor: '#ea580c' } : {}}
            >
              {completedQuizzes.length}
            </span>
          </button>
        </div>

        {/* Sort dropdown - dynamic, interactive and fully functional */}
        <div className="relative self-start mt-0.5">
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsSortDropdownOpen(!isSortDropdownOpen);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white text-slate-600 text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-xs hover:border-slate-300 transition-colors cursor-pointer select-none"
          >
            <span className="material-symbols-outlined text-[15px] sm:text-[16px] text-slate-400">swap_vert</span>
            Sort by: <span className="text-slate-900 ml-1 leading-none">
              {sortBy === 'scheduled_date' ? 'Scheduled Date' : 
               sortBy === 'recently_added' ? 'Recently Added' : 
               sortBy === 'subject' ? 'Subject' : 
               sortBy === 'status' ? 'Status' : 
               sortBy === 'az' ? 'A-Z' : 'Z-A'}
            </span>
            <span className="material-symbols-outlined text-[15px] sm:text-[16px] text-slate-400 ml-1">expand_more</span>
          </button>
          
          {isSortDropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsSortDropdownOpen(false)} />
              <div 
                onClick={(e) => e.stopPropagation()}
                className="absolute left-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 w-48 z-20 animate-[fadeIn_0.15s_ease-out] text-left"
              >
                {[
                  { key: 'scheduled_date', label: 'Scheduled Date' },
                  { key: 'recently_added', label: 'Recently Added' },
                  { key: 'subject', label: 'Subject' },
                  { key: 'status', label: 'Status' },
                  { key: 'az', label: 'A-Z' },
                  { key: 'za', label: 'Z-A' }
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSortBy(item.key);
                      setIsSortDropdownOpen(false);
                    }}
                    className={\`w-full text-left px-4.5 py-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-colors flex items-center justify-between cursor-pointer \${
                      sortBy === item.key 
                        ? 'bg-orange-50 text-orange-600' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }\`}
                    style={sortBy === item.key ? { color: '#f97316', backgroundColor: '#fff7ed' } : {}}
                  >
                    {item.label}
                    {sortBy === item.key && (
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>`;
  
  content = content.substring(0, startIdx) + replacementHTML + content.substring(tabsDivEndIdx + 14);
  fs.writeFileSync('src/components/Quizzes.tsx', content);
}

updateQuizzes();
