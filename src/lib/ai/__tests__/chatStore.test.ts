import assert from "node:assert/strict";
import {
  appendMessageToState,
  chatStorageKey,
  clearAllThreadsState,
  deleteThreadInState,
  loadAiChatState,
  MAX_CHAT_THREADS,
  saveAiChatState,
  selectThreadInState,
  startNewChatInState,
} from "../chatStore";

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.has(k) ? map.get(k)! : null; },
    key(i: number) { return [...map.keys()][i] ?? null; },
    removeItem(k: string) { map.delete(k); },
    setItem(k: string, v: string) { map.set(k, v); },
  };
}

const storage = makeMemoryStorage();

// 1. Idempotent bootstrap: calling load twice never creates duplicate blank threads
const s1 = loadAiChatState("user-a", storage);
const s2 = loadAiChatState("user-a", storage);
assert.equal(s1.threads.length, 1);
assert.equal(s2.threads.length, 1);
assert.equal(s1.activeId, s2.activeId);

// 2. Messages persist and survive reload; title derives from first user message
let st = appendMessageToState(s1, { id: "u1", role: "user", text: "Account kivabe khulbo?" }, 1000);
saveAiChatState("user-a", st, storage, false);
const reloaded = loadAiChatState("user-a", storage);
assert.equal(reloaded.threads[0].messages.length, 1);
assert.equal(reloaded.threads[0].title, "Account kivabe khulbo?");

// 3. Per-user isolation: user-b never sees user-a's chats
assert.notEqual(chatStorageKey("user-a"), chatStorageKey("user-b"));
const userB = loadAiChatState("user-b", storage);
assert.equal(userB.threads.length, 1);
assert.equal(userB.threads[0].messages.length, 0);

// 4. Starting new chat preserves previous non-empty chat in history
const oldId = reloaded.activeId;
st = startNewChatInState(reloaded, 2000);
assert.notEqual(st.activeId, oldId);
assert.equal(st.threads.length, 2);

// Switching back drops empty new thread and restores old messages
st = selectThreadInState(st, oldId);
assert.equal(st.activeId, oldId);
assert.equal(st.threads.length, 1);
assert.equal(st.threads[0].messages[0].role, "user");

// 5. Max 20 threads cap enforced cleanly
let many = loadAiChatState("user-cap", storage);
for (let i = 1; i <= 25; i++) {
  many = appendMessageToState(many, { id: `u-${i}`, role: "user", text: `Question ${i}` }, i * 100);
  many = startNewChatInState(many, i * 100 + 1);
}
assert.ok(many.threads.length <= MAX_CHAT_THREADS, `Expected <= ${MAX_CHAT_THREADS}, got ${many.threads.length}`);

// 6. Deleting a thread removes it; deleting the last thread resets cleanly to 1 blank thread
const beforeDel = many.threads.length;
const delId = many.threads[1].id;
const afterDel = deleteThreadInState(many, delId, 9999);
assert.equal(afterDel.threads.length, beforeDel - 1);
assert.ok(!afterDel.threads.some((t) => t.id === delId));

// 7. Delete all resets to one clean empty thread
const cleared = clearAllThreadsState(10000);
assert.equal(cleared.threads.length, 1);
assert.equal(cleared.threads[0].messages.length, 0);

console.log("chatStore tests ok");