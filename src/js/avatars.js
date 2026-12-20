// avatars.js: the avatars a kid can pick. Stored on the kid record by `id`,
// so ids must never change. Emoji keep the file small and need no image files;
// they look slightly different on Android, iPad and Windows, which is fine.

MG.avatars = (() => {
  const LIST = [
    { id: 'fox', emoji: '🦊', color: '#ffd8b5' },
    { id: 'panda', emoji: '🐼', color: '#dfe7f2' },
    { id: 'tiger', emoji: '🐯', color: '#ffe3a3' },
    { id: 'frog', emoji: '🐸', color: '#cdeec0' },
    { id: 'octopus', emoji: '🐙', color: '#f6cde0' },
    { id: 'unicorn', emoji: '🦄', color: '#e6d8fb' },
    { id: 'turtle', emoji: '🐢', color: '#c9ecd9' },
    { id: 'lion', emoji: '🦁', color: '#ffe0a8' },
    { id: 'koala', emoji: '🐨', color: '#dde3e8' },
    { id: 'penguin', emoji: '🐧', color: '#cfe6fa' },
    { id: 'monkey', emoji: '🐵', color: '#f0dcc6' },
    { id: 'dino', emoji: '🦖', color: '#d4efc4' },
    { id: 'owl', emoji: '🦉', color: '#eadfcf' },
    { id: 'whale', emoji: '🐳', color: '#c8e9f7' },
    { id: 'bee', emoji: '🐝', color: '#fff0a8' },
    { id: 'robot', emoji: '🤖', color: '#dfe2ea' },
  ];

  function byId(id) {
    return LIST.find((a) => a.id === id) || LIST[0];
  }

  return { LIST, byId };
})();
