const fs = require('fs');

let content = fs.readFileSync('src/components/SubjectDetail.tsx', 'utf8');

// Add import
if (!content.includes('ConfirmDeleteModal')) {
  content = content.replace(/(import React.*?;\n)/, `$1import ConfirmDeleteModal from './common/ConfirmDeleteModal';\n`);
}

// 1. Syllabus component
content = content.replace(
  `  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('All');`,
  `  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [topicToDelete, setTopicToDelete] = useState<number | null>(null);`
);
content = content.replace(
  `onClick={() => handleDelete(topic.id)}`,
  `onClick={() => setTopicToDelete(topic.id)}`
);
content = content.replace(
  `const handleDelete = async (id: number) => {`,
  `const handleDelete = async () => {
    if (topicToDelete === null) return;
    const id = topicToDelete;`
);
content = content.replace(
  `      </section>
    </div>
  );
}

function Vault({ subjectId }: { subjectId: number }) {`,
  `      </section>
      <ConfirmDeleteModal
        isOpen={!!topicToDelete}
        onClose={() => setTopicToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Topic"
        message="Are you sure you want to delete this topic?"
        itemType="topic"
      />
    </div>
  );
}

function Vault({ subjectId }: { subjectId: number }) {`
);


// 2. Vault component
content = content.replace(
  `  const [filter, setFilter] = useState<'All' | 'Images' | 'Documents'>('All');`,
  `  const [filter, setFilter] = useState<'All' | 'Images' | 'Documents'>('All');
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);`
);
content = content.replace(
  `onClick={() => handleDelete(item.id)}`,
  `onClick={() => setItemToDelete(item.id)}`
);
content = content.replace(
  `const handleDelete = async (id: number) => {`,
  `const handleDelete = async () => {
    if (itemToDelete === null) return;
    const id = itemToDelete;`
);
content = content.replace(
  `      </section>
    </div>
  );
}

function Resources({ subjectId }: { subjectId: number }) {`,
  `      </section>
      <ConfirmDeleteModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        onConfirm={handleDelete}
        title="Delete File"
        message="Are you sure you want to delete this file?"
        itemType="file"
      />
    </div>
  );
}

function Resources({ subjectId }: { subjectId: number }) {`
);


// 3. Resources component
content = content.replace(
  `  const [filter, setFilter] = useState<'All' | 'Links' | 'Videos'>('All');`,
  `  const [filter, setFilter] = useState<'All' | 'Links' | 'Videos'>('All');
  const [resourceToDelete, setResourceToDelete] = useState<number | null>(null);`
);
content = content.replace(
  `onClick={() => handleDelete(resource.id)}`,
  `onClick={() => setResourceToDelete(resource.id)}`
);
content = content.replace(
  `const handleDelete = async (id: number) => {`,
  `const handleDelete = async () => {
    if (resourceToDelete === null) return;
    const id = resourceToDelete;`
);
content = content.replace(
  `      </section>
    </div>
  );
}
`,
  `      </section>
      <ConfirmDeleteModal
        isOpen={!!resourceToDelete}
        onClose={() => setResourceToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Resource"
        message="Are you sure you want to delete this resource?"
        itemType="resource"
      />
    </div>
  );
}
`
);

fs.writeFileSync('src/components/SubjectDetail.tsx', content);
