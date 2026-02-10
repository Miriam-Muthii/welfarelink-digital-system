import sessionStore from "./utils/sessionStore.js";

async function testSession() {
  const phone = "+254740944288";

  console.log("=== TEST: Initial get (should be default) ===");
  let session = await sessionStore.get(phone);
  console.log(session);

  console.log("\n=== TEST: Set a new session ===");
  session = {
    path: ["main"],
    collected: { name: "John" },
    currentNode: "register"
  };
  await sessionStore.set(phone, session);

  let loaded = await sessionStore.get(phone);
  console.log("Loaded after set:", loaded);

  console.log("\n=== TEST: Update session ===");
  await sessionStore.update(phone, { collected: { name: "Jane", age: 25 } });
  let updated = await sessionStore.get(phone);
  console.log("Loaded after update:", updated);

  console.log("\n=== TEST: Delete session ===");
  await sessionStore.delete(phone);
  let deleted = await sessionStore.get(phone);
  console.log("Loaded after delete (should be null or default):", deleted);
}

testSession().catch(console.error);

import { loadMenusRecursively } from './helpers/menuLoader.js';
import path from 'path';

const menusDir = path.resolve('./menus'); // adjust to your menus folder
const allMenus = loadMenusRecursively(menusDir);

console.log("Loaded menus:", Object.keys(allMenus));
