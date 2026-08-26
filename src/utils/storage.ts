import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'storageConfig.json');

export function getStoragePath(): string {
  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (config.storagePath && fs.existsSync(config.storagePath)) {
        return config.storagePath;
      }
    } catch (e) {
      console.error('Error reading storage config:', e);
    }
  }
  return process.cwd();
}

export function setStoragePath(newPath: string): boolean {
  try {
    if (!fs.existsSync(newPath)) {
      fs.mkdirSync(newPath, { recursive: true });
    }
    fs.writeFileSync(configPath, JSON.stringify({ storagePath: newPath }, null, 2));
    return true;
  } catch (e) {
    console.error('Error setting storage config:', e);
    return false;
  }
}
