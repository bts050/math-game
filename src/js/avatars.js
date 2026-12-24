// avatars.js: the avatars a kid can pick. Stored on the kid record by `id`,
// so ids must never change. Emoji keep the file small and need no image files;
// they look slightly different on Android, iPad and Windows, which is fine.
// Only emoji from Unicode 12 or older, with no joined (ZWJ) sequences, so they
// show on Android 10+ and Windows 10/11.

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
    // Added later: new ones go at the end; never change or remove an id.
    { id: 'dog', emoji: '🐶', color: '#f3dfc6' },
    { id: 'poodle', emoji: '🐩', color: '#f6d6e6' },
    { id: 'hound', emoji: '🐕', color: '#e8dccb' },
    { id: 'guide_dog', emoji: '🦮', color: '#fbe7b8' },
    { id: 'rhino', emoji: '🦏', color: '#dfe3e8' },
    { id: 'cat', emoji: '🐱', color: '#ffe7c2' },
    { id: 'bunny', emoji: '🐰', color: '#f7dce8' },
    { id: 'hamster', emoji: '🐹', color: '#fde1c4' },
    { id: 'bear', emoji: '🐻', color: '#ead7c3' },
    { id: 'elephant', emoji: '🐘', color: '#dde6ef' },
    { id: 'hippo', emoji: '🦛', color: '#e6dcf2' },
    { id: 'sloth', emoji: '🦥', color: '#e5dccd' },
    { id: 'otter', emoji: '🦦', color: '#e3d6c8' },
    { id: 'hedgehog', emoji: '🦔', color: '#efe1cc' },
    { id: 'giraffe', emoji: '🦒', color: '#ffeab0' },
    { id: 'zebra', emoji: '🦓', color: '#e4e4e4' },
    { id: 'llama', emoji: '🦙', color: '#f2e6d6' },
    { id: 'shark', emoji: '🦈', color: '#d3e6f5' },
    { id: 'dolphin', emoji: '🐬', color: '#cdeaf7' },
    { id: 'parrot', emoji: '🦜', color: '#d6f0c8' },
    { id: 'flamingo', emoji: '🦩', color: '#fbd6e0' },
    { id: 'dragon', emoji: '🐲', color: '#d4efc4' },
    { id: 'butterfly', emoji: '🦋', color: '#d8e4fb' },
    { id: 'alien', emoji: '👽', color: '#d9f2d0' },
    { id: 'bone', emoji: '🦴', color: '#cfe0fb' },
    { id: 'paws', emoji: '🐾', color: '#fbe0c8' },
    { id: 'wolf', emoji: '🐺', color: '#dbe2ea' },
    { id: 'raccoon', emoji: '🦝', color: '#e2e6d8' },
    { id: 'kangaroo', emoji: '🦘', color: '#f6e2c4' },
    { id: 'long_neck', emoji: '🦕', color: '#d3ecdf' },
    { id: 'ladybug', emoji: '🐞', color: '#dcf0c9' },
    { id: 'crab', emoji: '🦀', color: '#cfe9f5' },
    { id: 'rocket', emoji: '🚀', color: '#dcd9f7' },
    { id: 'soccer_ball', emoji: '⚽', color: '#cdeec0' },
    { id: 'rainbow', emoji: '🌈', color: '#e3effc' },
    { id: 'donut', emoji: '🍩', color: '#fbdce8' },
    { id: 'pizza', emoji: '🍕', color: '#ffecb8' },
    { id: 'volleyball', emoji: '🏐', color: '#cfe0fb' },
    { id: 'hockey', emoji: '🏒', color: '#d8eef8' },
    { id: 'baseball', emoji: '⚾', color: '#d2ecc4' },
    { id: 'basketball', emoji: '🏀', color: '#e6dcf2' },
    { id: 'football', emoji: '🏈', color: '#d6f0c8' },
    { id: 'tennis', emoji: '🎾', color: '#cbe3f6' },
    { id: 'softball', emoji: '🥎', color: '#f6d6e6' },
    { id: 'lacrosse', emoji: '🥍', color: '#ffe7c2' },
    { id: 'ping_pong', emoji: '🏓', color: '#d9f2d0' },
    { id: 'bowling', emoji: '🎳', color: '#fff0a8' },
    { id: 'golf', emoji: '⛳', color: '#dff0fb' },
    { id: 'skateboard', emoji: '🛹', color: '#fbdce8' },
    { id: 'skis', emoji: '🎿', color: '#dcd9f7' },
  ];

  function byId(id) {
    return LIST.find((a) => a.id === id) || LIST[0];
  }

  return { LIST, byId };
})();
