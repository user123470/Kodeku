import {registerPlugin} from '@capacitor/core';

// Native storage-access-framework bridge (android/app/src/main/java/com/pocketcode/app/FolderPlugin.java).
// Methods: pick, current, forget, list, read, write, stat, create, remove, rename, move.
export const Folder=registerPlugin('Folder');
