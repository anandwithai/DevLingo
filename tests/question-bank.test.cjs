const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

// Read precisely the same bank that the browser executes.
const source = readFileSync(path.resolve(__dirname, '../dist/bank.js'), 'utf8')+'\n'+ readFileSync(path.resolve(__dirname, '../dist/learning.js'), 'utf8');
const {bank,topics,bankById} = vm.runInNewContext(source+'\n;({bank,topics,bankById})');
const prefixes = ['java','node','python','spring','sql','dsa','design','network','offense','defense','music','math','morse','space','electronics'];
const normalized = s => s.trim().replace(/\s+/g, ' ');

test('every subject contains at least 100 distinct answerable cards', () => {
  assert.equal(topics.length, prefixes.length);
  assert.ok(bank.length >= topics.length * 100);
  const ids = new Set();
  const prompts = new Set();
  for (const [topic, question, code, correct, wrong1, wrong2, explanation, id] of bank) {
    assert.ok(Number.isInteger(topic) && topic >= 0 && topic < topics.length, id);
    assert.match(id, new RegExp(`^${prefixes[topic]}\\.\\d{2,}$`));
    assert.ok(!ids.has(id), `duplicate id: ${id}`);
    ids.add(id);
    const prompt = `${topic}:${normalized(question).toLowerCase()}:${normalized(code)}`;
    assert.ok(!prompts.has(prompt), `duplicate prompt: ${id}`);
    prompts.add(prompt);
    for(const value of [question,correct,wrong1,wrong2,explanation]){
      assert.equal(typeof value, 'string');
      assert.ok(normalized(value).length > 0, `empty field: ${id}`);
    }
    assert.equal(typeof code, 'string');
    assert.equal(new Set([correct,wrong1,wrong2].map(normalized)).size, 3, `duplicate choices: ${id}`);
    assert.equal(bankById[id][7], id);
  }
  for(let i=0;i<topics.length;i++){
    assert.ok(bank.filter(q=>q[0]===i).length>=100, topics[i]);
  }
  assert.equal(Object.keys(bankById).length, bank.length);
});

test('original 84 question rows remain unchanged, including IDs, code, and choices', () => {
  const historicalHash = '842c383dbaeabf72444bf28ac8cb5070946d5ea0eeb41b8c29e7d01a1b7e07a6';
  const actualHash = createHash('sha256').update(JSON.stringify(bank.slice(0,84))).digest('hex');
  assert.equal(actualHash, historicalHash);
});
test('international Morse table, visual prompts and word boundaries',()=>{
 const {morseTable,signals,encodeMorse}=vm.runInNewContext(source+'\n;({morseTable,signals,encodeMorse})')
 const tree=['','E','T','I','A','N','M','S','U','R','W','D','K','G','O','H','V','F','','L','','P','J','B','X','C','Y','Z','Q']
 for(const [i,ch] of tree.entries())if(ch) assert.equal(morseTable[ch],(i+1).toString(2).slice(1).replaceAll('0','.').replaceAll('1','-'))
 for(let i=0;i<10;i++)assert.equal(morseTable[i],i<=5?'.'.repeat(i)+'-'.repeat(5-i):'-'.repeat(i-5)+'.'.repeat(10-i))
 assert.equal(encodeMorse('SOS'),'... --- ...')
 assert.equal(new Set(Object.values(morseTable)).size,36)
 for(const [id,pattern] of Object.entries(signals)){
  assert.equal(pattern,encodeMorse(bankById[id][3]))
  assert.equal(bankById[id][2],pattern)
 }
})
