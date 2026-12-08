const DATA_CHANGE_EVENT = 'kostku:data-change';
let revision = 0;

function emitDataChange() {
  revision += 1;
  window.dispatchEvent(new Event(DATA_CHANGE_EVENT));
}

if (typeof window !== 'undefined') window.addEventListener('storage', emitDataChange);

function subscribe(callback) {
  window.addEventListener(DATA_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener(DATA_CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  return revision;
}

export { emitDataChange, subscribe, getSnapshot };
