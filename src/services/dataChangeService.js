const DATA_CHANGE_EVENT = 'kostku:data-change';
let revision = 0;

function emitDataChange() {
  revision += 1;
  window.dispatchEvent(new Event(DATA_CHANGE_EVENT));
}

function subscribe(callback) {
  window.addEventListener(DATA_CHANGE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(DATA_CHANGE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getSnapshot() {
  return revision;
}

export { emitDataChange, subscribe, getSnapshot };
