const fs = require('fs');

let content = fs.readFileSync('src/components/SubjectDetail.tsx', 'utf8');

// Replace tabs
content = content.replace(
  `    { id: "vault", label: "Vault", icon: "inventory_2", count: counts.vault },
    {
      id: "resources",
      label: "Resources",
      icon: "link",
      count: counts.resources,
    },`,
  `    { id: "materials", label: "Materials", icon: "folder_open", count: (counts.vault || 0) + (counts.resources || 0) },`
);

// Replace activeTab conditions
content = content.replace(
  `        {activeTab === "vault" && <VaultTab subjectId={subjectId} />}
        {activeTab === "resources" && <ResourcesTab subjectId={subjectId} />}`,
  `        {activeTab === "materials" && <MaterialsTab subjectId={subjectId} />}`
);

fs.writeFileSync('src/components/SubjectDetail.tsx', content);
