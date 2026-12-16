// Build the portable HTML from the same sources used by index.html.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const html = read('index.html')
  .replace(
    /<link\s+rel="stylesheet"\s+href="style.css"\s*\/?>/,
    () => '<style>\n' + read('style.css') + '\n</style>',
  )
  .replace(
    /<script src="([\w.-]+)"><\/script>/g,
    (_, filename) => '<script>\n' + read(filename).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  )
  .replace('</head>', () => '<!--\n' + read('LICENSE') + '\n-->\n</head>');
if (/<script src=|<link\s+rel="stylesheet"/.test(html)) throw Error('Unexpected external dependency');
fs.writeFileSync(path.join(__dirname, 'Craftiverse.html'), html);
console.log('Craftiverse.html', Buffer.byteLength(html), 'bytes');
