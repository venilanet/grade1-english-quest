/*
 * 题库数据 v3.0.0 —— 收录课本出现的一切英文内容
 * 依据：2026 北师大版《小学英语活动课程》一年级上册（广东 2025 复审）
 * 说明：
 *   1. words 收录每个单元出现的全部单词（含标题词、人名、字母例词、歌谣实词）
 *   2. tag:"name" 为人名，题目里会附首字母提示，避免 emoji 歧义
 *   3. parts 为 A/B/C 分段（每段 5-6 词）；sentences 覆盖全部核心句型
 *   4. instructions 课堂用语 / project 项目句 / selfAssessment 自评句 / chants 歌曲与 chant
 *   5. story 为 Story time；letters 为字母表（本册只学 a-l，m-z 标注 common）
 *   6. 六类题目由 app.js 自动生成，不需要手写题目
 */
window.GAME_DATA = {
  meta: {
    book: "小学英语活动课程",
    publisher: "北京师范大学出版社",
    grade: "一年级上册",
    edition: "广东省中小学教材审定委员会2025年复审通过",
    version: "3.0.0"
  },

  /* ===== 字母表：本册教材只学 a-l ===== */
  letters: [
    { upper: "A", lower: "a", examples: ["Ann", "apple"], unit: "u1" },
    { upper: "B", lower: "b", examples: ["boy", "banana"], unit: "u1" },
    { upper: "C", lower: "c", examples: ["cat", "cow"], unit: "u2" },
    { upper: "D", lower: "d", examples: ["duck", "dog"], unit: "u2" },
    { upper: "E", lower: "e", examples: ["egg", "elephant"], unit: "u3" },
    { upper: "F", lower: "f", examples: ["fish", "frog"], unit: "u3" },
    { upper: "G", lower: "g", examples: ["gift", "girl"], unit: "u4" },
    { upper: "H", lower: "h", examples: ["hat", "hammer"], unit: "u4" },
    { upper: "I", lower: "i", examples: ["insect", "ice cream"], unit: "u5" },
    { upper: "J", lower: "j", examples: ["jacket", "jump"], unit: "u5" },
    { upper: "K", lower: "k", examples: ["Ken", "kite"], unit: "u6" },
    { upper: "L", lower: "l", examples: ["Lily", "lollipop"], unit: "u6" },
    { upper: "M", lower: "m", examples: ["monkey"], unit: "", common: true },
    { upper: "N", lower: "n", examples: ["nose"], unit: "", common: true },
    { upper: "O", lower: "o", examples: ["orange"], unit: "", common: true },
    { upper: "P", lower: "p", examples: ["pencil"], unit: "", common: true },
    { upper: "Q", lower: "q", examples: ["queen"], unit: "", common: true },
    { upper: "R", lower: "r", examples: ["robot"], unit: "", common: true },
    { upper: "S", lower: "s", examples: ["school"], unit: "", common: true },
    { upper: "T", lower: "t", examples: ["teacher"], unit: "", common: true },
    { upper: "U", lower: "u", examples: ["umbrella"], unit: "", common: true },
    { upper: "V", lower: "v", examples: ["van"], unit: "", common: true },
    { upper: "W", lower: "w", examples: ["window"], unit: "", common: true },
    { upper: "X", lower: "x", examples: ["box"], unit: "", common: true },
    { upper: "Y", lower: "y", examples: ["yellow"], unit: "", common: true },
    { upper: "Z", lower: "z", examples: ["zoo"], unit: "", common: true }
  ],
  alphabetSong: [
    "A B C D E F G", "H I J K L M N O P", "Q R S", "T U V", "W X", "Y and Z"
  ],

  /* ===== 对话问答对（给上句选下句，全部取自课本原句）=====
     q = 上句，a = 课本下句，opts = 干扰项（也取自课本其他原句），zh = 中文 */
  dialogPairs: [
    { unit: "u1", q: "Hi, Ken. How are you?", a: "Hi, Ann. I'm fine. Thank you.",
      opts: ["Hello, I'm Ken.", "Thank you."], zh: "你好，肯。你好吗？→ Hi, Ann. I'm fine. Thank you.（你好，安。我很好，谢谢你。）" },
    { unit: "u3", q: "What's this?", a: "It's a bag.",
      opts: ["It's red.", "I'm seven."], zh: "这是什么？→ It's a bag.（是个书包。）" },
    { unit: "u3", q: "Is it a ruler?", a: "No. Look, it's a pencil.",
      opts: ["It's a bag.", "Two boys."], zh: "它是一把尺子吗？→ No. Look, it's a pencil.（不是。看，是支铅笔。）" },
    { unit: "u4", q: "What colour is it?", a: "It's red.",
      opts: ["It's a bag.", "I'm six."], zh: "它是什么颜色？→ It's red.（是红色。）" },
    { unit: "u4", q: "Is it a gift?", a: "No, it's for you.",
      opts: ["It's blue!", "Five!"], zh: "这是一份礼物吗？→ No, it's for you.（不，它是给你的。）" },
    { unit: "u5", q: "How many boys?", a: "Two boys.",
      opts: ["I'm seven.", "It's a book."], zh: "有多少个男孩？→ Two boys.（两个男孩。）" },
    { unit: "u5", q: "What's your number?", a: "Five!",
      opts: ["Three.", "It's a ruler."], zh: "你的号码是多少？→ Five!（五号！）" },
    { unit: "u6", q: "How old are you?", a: "I'm seven.",
      opts: ["Two boys.", "It's a bag."], zh: "你几岁？→ I'm seven.（我七岁。）" }
  ],

  /* ===== 课堂用语（课本出现的板块指令与动作指令）===== */
  classroom: [
    { en: "Let's listen and act.", zh: "听一听，演一演。" },
    { en: "Let's touch and say.", zh: "碰一碰，说一说。" },
    { en: "Let's listen and say.", zh: "听一听，说一说。" },
    { en: "Let's look and say.", zh: "看一看，说一说。" },
    { en: "Let's draw and say.", zh: "画一画，说一说。" },
    { en: "Let's act.", zh: "一起演一演。" },
    { en: "Let's sing.", zh: "一起唱一唱。" },
    { en: "Let's match and say.", zh: "连一连，说一说。" },
    { en: "Let's guess.", zh: "一起猜一猜。" },
    { en: "Let's choose and say.", zh: "选一选，说一说。" },
    { en: "Let's colour and say.", zh: "涂一涂，说一说。" },
    { en: "Let's listen and write.", zh: "听一听，写一写。" },
    { en: "Let's count and say.", zh: "数一数，说一说。" },
    { en: "Game time.", zh: "游戏时间。" },
    { en: "Stand up, please.", zh: "请起立。" },
    { en: "Sit down, please.", zh: "请坐下。" },
    { en: "Hands up, please.", zh: "请举起手。" },
    { en: "Hands down, please.", zh: "请放下手。" },
    { en: "Take out your book.", zh: "拿出你的书。" },
    { en: "Open your book.", zh: "打开你的书。" },
    { en: "Close your book.", zh: "合上你的书。" },
    { en: "Draw an apple.", zh: "画一个苹果。" },
    { en: "Colour it red, please.", zh: "请把它涂成红色。" },
    { en: "Find the numbers in your group.", zh: "找出你小组中的数字。" }
  ],

  /* ===== Story time（课本 p49，只收录可核实的课文正文）===== */
  story: {
    title: "Visit our friends",
    titleZh: "拜访我们的朋友",
    lines: [
      { en: "Visit our friends.", zh: "拜访我们的朋友。" },
      { en: "Where is Tiantian?", zh: "甜甜在哪里？" },
      { en: "Let's go.", zh: "我们走吧。" }
    ]
  },

  units: [
    {
      id: "u1", no: 1,
      title: "My friends", titleZh: "我的朋友",
      question: "Who are your friends?",
      badge: { name: "交友小达人", emoji: "🌟" },
      words: [
        { en: "hello", zh: "你好", emoji: "👋", unit: "u1" },
        { en: "hi", zh: "嗨", emoji: "🙋", unit: "u1" },
        { en: "I'm", zh: "我是", emoji: "🗣️", unit: "u1" },
        { en: "stand up", zh: "站起来", emoji: "🧍", unit: "u1" },
        { en: "please", zh: "请", emoji: "🙏", unit: "u1" },
        { en: "sit down", zh: "坐下", emoji: "🪑", unit: "u1" },
        { en: "my", zh: "我的", emoji: "🙌", unit: "u1" },
        { en: "friends", zh: "朋友们", emoji: "👫", unit: "u1" },
        { en: "Ken", zh: "肯（人名）", emoji: "👦🏻", unit: "u1", tag: "name" },
        { en: "Ann", zh: "安（人名）", emoji: "👧🏻", unit: "u1", tag: "name" },
        { en: "Li Ran", zh: "李然（人名）", emoji: "👦🏼", unit: "u1", tag: "name" },
        { en: "Beibei", zh: "贝贝（人名）", emoji: "🧒🏻", unit: "u1", tag: "name" },
        { en: "Li Wei", zh: "李薇（人名）", emoji: "👧🏼", unit: "u1", tag: "name" },
        { en: "Lily", zh: "莉莉（人名）", emoji: "👧🏽", unit: "u1", tag: "name" },
        { en: "Mum", zh: "妈妈", emoji: "👩", unit: "u1", tag: "name" },
        { en: "Dad", zh: "爸爸", emoji: "👨", unit: "u1", tag: "name" },
        { en: "apple", zh: "苹果", emoji: "🍎", unit: "u1", from: "letters" },
        { en: "boy", zh: "男孩", emoji: "👦", unit: "u1", from: "letters" },
        { en: "banana", zh: "香蕉", emoji: "🍌", unit: "u1", from: "letters" }
      ],
      parts: [
        { name: "A", words: ["hello", "hi", "I'm", "stand up", "please", "sit down"] },
        { name: "B", words: ["my", "friends", "Ken", "Ann", "Li Ran", "Beibei"] },
        { name: "C", words: ["Li Wei", "Lily", "Mum", "Dad", "apple", "boy", "banana"] }
      ],
      sentences: [
        { text: "Hello, I'm ___.", answer: "Ken", options: ["Ken", "Ann", "Beibei"], zh: "你好，我是肯。" },
        { text: "Hi, I'm ___.", answer: "Li Ran", options: ["Li Ran", "Ken", "Ann"], zh: "嗨，我是李然。" },
        { text: "Hi, ___.", answer: "Ann", options: ["Ann", "Ken", "Lily"], zh: "你好，安。" },
        { text: "Hello, I'm ___.", answer: "Beibei", options: ["Beibei", "Lily", "Ken"], zh: "你好，我是贝贝。" },
        { text: "Stand up, ___.", answer: "please", options: ["please", "hello", "hi"], zh: "请起立。" },
        { text: "Sit down, ___.", answer: "please", options: ["please", "hi", "hello"], zh: "请坐下。" },
        { text: "How are you? I'm ___.", answer: "fine", options: ["fine", "hello", "Ken"], zh: "你好吗？我很好。" },
        { text: "Hi, I'm ___.", answer: "Lily", options: ["Lily", "Ann", "Ken"], zh: "嗨，我是莉莉。" },
        { text: "Good ___, Ken.", answer: "morning", options: ["morning", "bye", "hello"], zh: "早上好，肯。" },
        { text: "___ you.", answer: "Thank", options: ["Thank", "Hello", "Stand"], zh: "谢谢你。" },
        { text: "Goodbye, ___.", answer: "Ken", options: ["Ken", "Ann", "Lily"], zh: "再见，肯。" }
      ],
      spellWords: ["apple", "boy", "banana"],
      letters: { chars: ["a", "b"], examples: ["Ann", "apple", "boy", "banana"] },
      dialogue: [
        { speaker: "Ken", en: "Hello, I'm Ken.", zh: "你好，我是肯。" },
        { speaker: "同学", en: "Hi!", zh: "你好！" },
        { speaker: "同学", en: "Hi, Ken.", zh: "你好，肯。" },
        { speaker: "Ann", en: "Hi.", zh: "你好。" },
        { speaker: "Li Ran", en: "Hello, I'm Li Ran.", zh: "你好，我是李然。" },
        { speaker: "Ken", en: "Hi, I'm Ken.", zh: "嗨，我是肯。" },
        { speaker: "同学", en: "Hi, Beibei.", zh: "你好，贝贝。" },
        { speaker: "同学", en: "Hi, Ken.", zh: "你好，肯。" },
        { speaker: "同学", en: "Hi, Li Ran.", zh: "你好，李然。" },
        { speaker: "Beibei", en: "Hi, I'm Beibei.", zh: "你好，我是贝贝。" },
        { speaker: "Li Wei", en: "Hi, I'm Li Wei.", zh: "你好，我是李薇。" },
        { speaker: "大家", en: "Hello.", zh: "你好。" },
        { speaker: "老师", en: "Stand up, please.", zh: "请起立。" },
        { speaker: "老师", en: "Sit down, please.", zh: "请坐下。" },
        { speaker: "Ken", en: "Hello, hello, I'm Ken.", zh: "你好，你好，我是肯。" },
        { speaker: "Ann", en: "Hi, Ken. How are you?", zh: "你好，肯。你好吗？" },
        { speaker: "Ann", en: "Hello, hello, I'm Ann.", zh: "你好，你好，我是安。" },
        { speaker: "Ken", en: "Hi, Ann. I'm fine. Thank you.", zh: "你好，安。我很好，谢谢你。" },
        { speaker: "Lily", en: "Hi, I'm Lily.", zh: "你好，我是莉莉。" }
      ],
      instructions: [
        "Let's listen and act.", "Let's touch and say.", "Let's listen and say.",
        "Let's act.", "Let's sing.", "Let's match and say.",
        "Stand up, please.", "Sit down, please."
      ],
      chants: [
        {
          title: "Hello, hello", titleZh: "你好，你好（课本歌曲）",
          lines: [
            { en: "Hello, hello, I'm Ken.", zh: "你好，你好，我是肯。" },
            { en: "Hi, Ken. How are you?", zh: "你好，肯。你好吗？" },
            { en: "Hello, hello, I'm Ann.", zh: "你好，你好，我是安。" },
            { en: "Hi, Ann. I'm fine. Thank you.", zh: "你好，安。我很好，谢谢你。" }
          ]
        },
        {
          title: "An apple for you", titleZh: "给你的苹果（字母 chant）",
          lines: [
            { en: "An apple for you, an apple for me,", zh: "给你一个苹果，给我一个苹果，" },
            { en: "an apple for my new friend. Hello!", zh: "给我的新朋友一个苹果。你好！" },
            { en: "A banana for you, a banana for me,", zh: "给你一根香蕉，给我一根香蕉，" },
            { en: "a banana for my new friend. Hi!", zh: "给我的新朋友一根香蕉。嗨！" }
          ]
        }
      ],
      project: ["Make a name card.", "Hi, I'm Lily.", "Hello, I'm..."],
      selfAssessment: ["I can say my name.", "I can say hello to others.", "I can make new friends."]
    },

    {
      id: "u2", no: 2,
      title: "About me", titleZh: "关于我",
      question: "What do you know about yourself?",
      badge: { name: "自我介绍小能手", emoji: "🧒" },
      words: [
        { en: "a", zh: "一（个）", emoji: "🔤", unit: "u2" },
        { en: "girl", zh: "女孩", emoji: "👧", unit: "u2" },
        { en: "boy", zh: "男孩", emoji: "👦", unit: "u2" },
        { en: "robot", zh: "机器人", emoji: "🤖", unit: "u2" },
        { en: "teacher", zh: "老师", emoji: "👩‍🏫", unit: "u2" },
        { en: "cat", zh: "猫", emoji: "🐱", unit: "u2", from: "letters" },
        { en: "cow", zh: "奶牛", emoji: "🐄", unit: "u2", from: "letters" },
        { en: "duck", zh: "鸭子", emoji: "🦆", unit: "u2", from: "letters" },
        { en: "dog", zh: "狗", emoji: "🐶", unit: "u2", from: "letters" },
        { en: "Chen Zhe", zh: "陈哲（人名）", emoji: "👦🏼", unit: "u2", tag: "name" },
        { en: "Mr Wang", zh: "王老师（人名）", emoji: "👨‍🏫", unit: "u2", tag: "name" },
        { en: "Cindy", zh: "辛迪（人名）", emoji: "👧🏻", unit: "u2", tag: "name" },
        { en: "Coco", zh: "可可（人名）", emoji: "👧🏽", unit: "u2", tag: "name" },
        { en: "Jack", zh: "杰克（人名）", emoji: "👦🏻", unit: "u2", tag: "name" },
        { en: "Lin Li", zh: "林丽（人名）", emoji: "👧🏼", unit: "u2", tag: "name" },
        { en: "Mike", zh: "迈克（人名）", emoji: "👦🏽", unit: "u2", tag: "name" },
        { en: "Lisa", zh: "丽萨（人名）", emoji: "👧🏾", unit: "u2", tag: "name" },
        { en: "Li Mei", zh: "李梅（人名）", emoji: "👧", unit: "u2", tag: "name" },
        { en: "Jay", zh: "杰伊（人名）", emoji: "👦", unit: "u2", tag: "name" },
        { en: "Lulu", zh: "露露（人名）", emoji: "🤖", unit: "u2", tag: "name" },
        { en: "Ms Chen", zh: "陈老师（人名）", emoji: "👩‍🏫", unit: "u2", tag: "name" },
        { en: "Andy", zh: "安迪（人名）", emoji: "👦", unit: "u2", tag: "name" },
        { en: "Liu Miao", zh: "刘淼（人名）", emoji: "👧", unit: "u2", tag: "name" }
      ],
      parts: [
        { name: "A", words: ["a", "girl", "boy", "robot", "teacher"] },
        { name: "B", words: ["cat", "cow", "duck", "dog", "Cindy", "Coco"] },
        { name: "C", words: ["Chen Zhe", "Mr Wang", "Jack", "Lin Li", "Mike", "Lisa"] },
        { name: "D", words: ["Li Mei", "Jay", "Lulu", "Ms Chen", "Andy", "Liu Miao"] }
      ],
      sentences: [
        { text: "Ann is a ___.", answer: "girl", options: ["girl", "boy", "robot"], zh: "安是个女孩。" },
        { text: "Li Ran is a ___.", answer: "boy", options: ["boy", "girl", "teacher"], zh: "李然是个男孩。" },
        { text: "I'm a ___.", answer: "robot", options: ["robot", "girl", "boy"], zh: "我是一个机器人。" },
        { text: "Cindy is a ___.", answer: "girl", options: ["girl", "boy", "robot"], zh: "辛迪是个女孩。" },
        { text: "Mike is a ___.", answer: "boy", options: ["boy", "girl", "teacher"], zh: "迈克是个男孩。" },
        { text: "Lisa is a ___.", answer: "girl", options: ["girl", "boy", "robot"], zh: "丽萨是个女孩。" },
        { text: "Ms Chen is a ___.", answer: "teacher", options: ["teacher", "boy", "girl"], zh: "陈老师是一名老师。" },
        { text: "Liu Miao is a ___.", answer: "girl", options: ["girl", "boy", "robot"], zh: "刘淼是个女孩。" },
        { text: "Andy is a ___.", answer: "boy", options: ["boy", "girl", "teacher"], zh: "安迪是个男孩。" },
        { text: "Lulu is a ___.", answer: "robot", options: ["robot", "girl", "boy"], zh: "露露是个机器人。" },
        { text: "Hands up, ___.", answer: "please", options: ["please", "girl", "boy"], zh: "请举起手。" },
        { text: "Hands down, ___.", answer: "please", options: ["please", "boy", "girl"], zh: "请放下手。" }
      ],
      spellWords: ["cat", "cow", "duck", "dog"],
      letters: { chars: ["c", "d"], examples: ["cat", "cow", "duck", "dog"] },
      dialogue: [
        { speaker: "Ann", en: "Ann is a girl.", zh: "安是个女孩。" },
        { speaker: "Li Ran", en: "Li Ran is a boy.", zh: "李然是个男孩。" },
        { speaker: "机器人", en: "I'm a robot.", zh: "我是一个机器人。" },
        { speaker: "Chen Zhe", en: "Chen Zhe", zh: "陈哲" },
        { speaker: "Cindy", en: "Cindy is a girl.", zh: "辛迪是个女孩。" },
        { speaker: "Coco", en: "a girl", zh: "一个女孩" },
        { speaker: "Jack", en: "a boy", zh: "一个男孩" },
        { speaker: "Lin Li", en: "a teacher", zh: "一位老师" },
        { speaker: "Mike", en: "Mike is a boy.", zh: "迈克是个男孩。" },
        { speaker: "Lisa", en: "Lisa is a girl.", zh: "丽萨是个女孩。" },
        { speaker: "老师", en: "Hands up, please.", zh: "请举起手。" },
        { speaker: "老师", en: "Hands down, please.", zh: "请放下手。" },
        { speaker: "Li Mei", en: "My name is Li Mei. Play with me.", zh: "我叫李梅。和我一起玩。" },
        { speaker: "Jay", en: "My name is Jay. Play with me.", zh: "我叫杰伊。和我一起玩。" },
        { speaker: "Liu Miao", en: "Liu Miao is a girl.", zh: "刘淼是个女孩。" },
        { speaker: "Andy", en: "Andy is a boy.", zh: "安迪是个男孩。" },
        { speaker: "Lulu", en: "Lulu is a robot.", zh: "露露是个机器人。" },
        { speaker: "Ms Chen", en: "Ms Chen is a teacher.", zh: "陈老师是一名老师。" }
      ],
      instructions: [
        "Let's listen and act.", "Let's look and say.", "Let's draw and say.",
        "Let's act.", "Let's sing.", "Let's match and say.",
        "Hands up, please.", "Hands down, please."
      ],
      chants: [
        {
          title: "Girls and boys", titleZh: "女孩和男孩（课本歌曲）",
          lines: [
            { en: "Girls and boys, come and play.", zh: "女孩和男孩，来玩吧。" },
            { en: "My name is Li Mei. Play with me.", zh: "我叫李梅。和我一起玩。" },
            { en: "Boys and girls, come and play.", zh: "男孩和女孩，来玩吧。" },
            { en: "My name is Jay. Play with me.", zh: "我叫杰伊。和我一起玩。" }
          ]
        },
        {
          title: "A dog says woof", titleZh: "小狗汪汪叫（字母 chant）",
          lines: [
            { en: 'A dog says "woof, woof"!', zh: "小狗汪汪叫！" },
            { en: 'A cat says "meow, meow".', zh: "小猫喵喵叫。" },
            { en: 'A duck says "quack, quack".', zh: "鸭子嘎嘎叫。" },
            { en: "How about a cow?", zh: "奶牛怎么叫？" }
          ]
        }
      ],
      project: ["Make a poster about you.", "About me", "Name: ______", "This is me.", "I'm a ______."],
      selfAssessment: ["I can say I'm a boy/girl.", "I can talk about people around me.", "I can introduce myself."]
    },

    {
      id: "u3", no: 3,
      title: "At school", titleZh: "在学校",
      question: "What do you use at school?",
      badge: { name: "文具小行家", emoji: "🎒" },
      words: [
        { en: "what", zh: "什么", emoji: "❓", unit: "u3" },
        { en: "this", zh: "这，这个", emoji: "👆", unit: "u3" },
        { en: "It's", zh: "它是", emoji: "💬", unit: "u3" },
        { en: "bag", zh: "包 / 书包", emoji: "🎒", unit: "u3" },
        { en: "book", zh: "书", emoji: "📖", unit: "u3" },
        { en: "pencil", zh: "铅笔", emoji: "✏️", unit: "u3" },
        { en: "ruler", zh: "尺子", emoji: "📏", unit: "u3" },
        { en: "no", zh: "不，不行", emoji: "🚫", unit: "u3" },
        { en: "school", zh: "学校", emoji: "🏫", unit: "u3" },
        { en: "egg", zh: "鸡蛋", emoji: "🥚", unit: "u3", from: "letters" },
        { en: "elephant", zh: "大象", emoji: "🐘", unit: "u3", from: "letters" },
        { en: "fish", zh: "鱼", emoji: "🐟", unit: "u3", from: "letters" },
        { en: "frog", zh: "青蛙", emoji: "🐸", unit: "u3", from: "letters" }
      ],
      parts: [
        { name: "A", words: ["what", "this", "It's", "bag", "book", "pencil"] },
        { name: "B", words: ["ruler", "no", "school", "egg", "elephant", "fish"] },
        { name: "C", words: ["frog"] }
      ],
      sentences: [
        { text: "What's this? It's a ___.", answer: "bag", options: ["bag", "book", "ruler"], zh: "这是什么？是个书包。" },
        { text: "What's this? It's a ___.", answer: "book", options: ["book", "pencil", "bag"], zh: "这是什么？是一本书。" },
        { text: "What's this? It's a ___.", answer: "ruler", options: ["ruler", "pencil", "bag"], zh: "这是什么？是一把尺子。" },
        { text: "Is it a ___?", answer: "ruler", options: ["ruler", "pencil", "bag"], zh: "它是一把尺子吗？" },
        { text: "No. Look, it's a ___.", answer: "pencil", options: ["pencil", "book", "bag"], zh: "不是。看，是支铅笔。" },
        { text: "It's a ___.", answer: "bag", options: ["bag", "egg", "fish"], zh: "这是个书包。" },
        { text: "Take out your ___.", answer: "book", options: ["book", "bag", "ruler"], zh: "拿出你的书。" },
        { text: "Open your ___.", answer: "book", options: ["book", "pencil", "bag"], zh: "打开你的书。" },
        { text: "Close your ___.", answer: "book", options: ["book", "pencil", "bag"], zh: "合上你的书。" },
        { text: "What's in your ___?", answer: "bag", options: ["bag", "book", "ruler"], zh: "你的包里有什么？" }
      ],
      spellWords: ["egg", "fish", "frog"],
      letters: { chars: ["e", "f"], examples: ["egg", "elephant", "fish", "frog"] },
      dialogue: [
        { speaker: "Ann", en: "What's this?", zh: "这是什么？" },
        { speaker: "Ken", en: "It's a bag.", zh: "这是个书包。" },
        { speaker: "Ann", en: "What's this?", zh: "这是什么？" },
        { speaker: "Ken", en: "It's a book.", zh: "这是一本书。" },
        { speaker: "Ann", en: "Is it a ruler?", zh: "它是一把尺子吗？" },
        { speaker: "Ken", en: "No. Look, it's a pencil.", zh: "不是。看，是支铅笔。" },
        { speaker: "Ann", en: "What's this?", zh: "这是什么？" },
        { speaker: "Ken", en: "It's a ruler.", zh: "这是一把尺子。" },
        { speaker: "老师", en: "Take out your book.", zh: "拿出你的书。" },
        { speaker: "老师", en: "Open your book.", zh: "打开你的书。" },
        { speaker: "老师", en: "Close your book.", zh: "合上你的书。" }
      ],
      instructions: [
        "Let's listen and act.", "Let's look and say.", "Let's guess.",
        "Let's act.", "Let's sing.", "Let's match and say.",
        "Take out your book.", "Open your book.", "Close your book."
      ],
      chants: [
        {
          title: "It's a book", titleZh: "这是一本书（课本歌曲）",
          lines: [
            { en: "It's a book, it's a book.", zh: "这是一本书，这是一本书。" },
            { en: "It's a ruler, it's a ruler.", zh: "这是一把尺子，这是一把尺子。" },
            { en: "Stand up, sit down. Stand up, sit down.", zh: "起立，坐下。起立，坐下。" },
            { en: "It's a pencil, it's a pencil.", zh: "这是一支铅笔，这是一支铅笔。" },
            { en: "It's a bag, it's a bag.", zh: "这是一个书包，这是一个书包。" }
          ]
        },
        {
          title: "An elephant can walk", titleZh: "大象会走路（字母 chant）",
          lines: [
            { en: "An elephant can walk. Walk, walk, walk.", zh: "大象会走路。走呀走。" },
            { en: "A frog can jump. Jump, jump, jump.", zh: "青蛙会跳。跳呀跳。" },
            { en: "A fish can swim. Swim, swim, swim.", zh: "小鱼会游。游呀游。" },
            { en: "An egg can roll. Roll, roll, roll.", zh: "鸡蛋会滚。滚呀滚。" }
          ]
        }
      ],
      project: ["Make a poster about school things.", "What's in your bag?", "Draw and say.", "MY SCHOOL THINGS"],
      selfAssessment: ["I can say school things.", "I can ask about school things.", "I know the things I use at school."]
    }
    ,
    {
      id: "u4", no: 4,
      title: "A colourful world", titleZh: "多彩的世界",
      question: "What colours are around you?",
      badge: { name: "色彩小画家", emoji: "🌈" },
      words: [
        { en: "colour", zh: "颜色；涂色", emoji: "🎨", unit: "u4" },
        { en: "red", zh: "红色", emoji: "🔴", unit: "u4" },
        { en: "yellow", zh: "黄色", emoji: "🟡", unit: "u4" },
        { en: "blue", zh: "蓝色", emoji: "🔵", unit: "u4" },
        { en: "green", zh: "绿色", emoji: "🟢", unit: "u4" },
        { en: "brown", zh: "棕色", emoji: "🟤", unit: "u4" },
        { en: "world", zh: "世界", emoji: "🌍", unit: "u4" },
        { en: "gift", zh: "礼物", emoji: "🎁", unit: "u4", from: "letters" },
        { en: "girl", zh: "女孩", emoji: "👧", unit: "u4", from: "letters" },
        { en: "hat", zh: "帽子", emoji: "🎩", unit: "u4", from: "letters" },
        { en: "hammer", zh: "锤子", emoji: "🔨", unit: "u4", from: "letters" },
        { en: "apple", zh: "苹果", emoji: "🍎", unit: "u4" },
        { en: "sun", zh: "太阳", emoji: "☀️", unit: "u4" },
        { en: "sea", zh: "大海", emoji: "🌊", unit: "u4" },
        { en: "tree", zh: "树", emoji: "🌳", unit: "u4" }
      ],
      parts: [
        { name: "A", words: ["colour", "red", "yellow", "blue", "green", "brown"] },
        { name: "B", words: ["world", "gift", "girl", "hat", "hammer"] },
        { name: "C", words: ["apple", "sun", "sea", "tree"] }
      ],
      sentences: [
        { text: "What colour is it? It's ___.", answer: "red", options: ["red", "blue", "green"], zh: "它是什么颜色？是红色。" },
        { text: "What colour is it? It's ___.", answer: "blue", options: ["blue", "green", "yellow"], zh: "它是什么颜色？是蓝色。" },
        { text: "What ___?", answer: "colour", options: ["colour", "bag", "boy"], zh: "什么颜色？" },
        { text: "Colour it ___.", answer: "yellow", options: ["yellow", "brown", "red"], zh: "把它涂成黄色。" },
        { text: "Colour it ___, please.", answer: "red", options: ["red", "green", "brown"], zh: "请把它涂成红色。" },
        { text: "It's ___!", answer: "blue", options: ["blue", "green", "yellow"], zh: "是蓝色！" },
        { text: "Yes. It's ___.", answer: "green", options: ["green", "red", "brown"], zh: "是的，是绿色。" },
        { text: "Is it a ___?", answer: "gift", options: ["gift", "hat", "red"], zh: "这是一份礼物吗？" },
        { text: "Is it ___?", answer: "blue", options: ["blue", "red", "yellow"], zh: "它是蓝色的吗？" },
        { text: "Draw an ___.", answer: "apple", options: ["apple", "hat", "gift"], zh: "画一个苹果。" }
      ],
      spellWords: ["gift", "girl", "hat", "hammer"],
      letters: { chars: ["g", "h"], examples: ["gift", "girl", "hat", "hammer"] },
      dialogue: [
        { speaker: "老师", en: "Colour it red.", zh: "把它涂成红色。" },
        { speaker: "老师", en: "Colour it yellow.", zh: "把它涂成黄色。" },
        { speaker: "Ann", en: "What colour?", zh: "什么颜色？" },
        { speaker: "Ann", en: "What colour is it?", zh: "它是什么颜色？" },
        { speaker: "Ken", en: "It's red.", zh: "是红色。" },
        { speaker: "Ann", en: "What colour is it?", zh: "它是什么颜色？" },
        { speaker: "Ken", en: "It's blue!", zh: "是蓝色！" },
        { speaker: "Ann", en: "Yes.", zh: "是的。" },
        { speaker: "老师", en: "Draw an apple.", zh: "画一个苹果。" },
        { speaker: "老师", en: "Colour it red, please.", zh: "请把它涂成红色。" },
        { speaker: "Ken", en: "Is it a gift?", zh: "这是一份礼物吗？" },
        { speaker: "Ann", en: "No, it's for you.", zh: "不，它是给你的。" },
        { speaker: "大家", en: "What colours are they?", zh: "它们是什么颜色？" }
      ],
      instructions: [
        "Let's listen and act.", "Let's look and say.", "Let's guess.",
        "Let's act.", "Let's sing.", "Let's colour and say.",
        "Draw an apple.", "Colour it red, please."
      ],
      chants: [
        {
          title: "Colours all around", titleZh: "缤纷色彩（课本歌曲）",
          lines: [
            { en: "Colours all around, colours you can see.", zh: "色彩四处环绕，色彩处处可见。" },
            { en: "Yellow in the sun, blue in the sea!", zh: "太阳黄澄澄，大海蓝汪汪！" },
            { en: "Red in the apples, and green in the tree!", zh: "苹果红艳艳，树木绿油油！" }
          ]
        },
        {
          title: "Is it a gift?", titleZh: "这是礼物吗（字母 chant）",
          lines: [
            { en: "Is it a gift? Is it blue?", zh: "这是一份礼物吗？它是蓝色的吗？" },
            { en: "Is it for the girl? No, it's for you.", zh: "它是给那个女孩的吗？不，它是给你的。" },
            { en: "Is it a hat? Is it red?", zh: "这是一顶帽子吗？它是红色的吗？" },
            { en: "Is it for the girl? No, it's for you.", zh: "它是给那个女孩的吗？不，它是给你的。" }
          ]
        }
      ],
      project: ["Find colours in life and paint.", "What colours are they?"],
      selfAssessment: ["I can say different colours.", "I can play colour games.", "I know colours around me."]
    },

    {
      id: "u5", no: 5,
      title: "Teams", titleZh: "小团队",
      question: "How many kids are there in a team?",
      badge: { name: "数数小高手", emoji: "🔢" },
      words: [
        { en: "team", zh: "队，组", emoji: "👥", unit: "u5" },
        { en: "how many", zh: "多少", emoji: "🤔", unit: "u5" },
        { en: "child", zh: "儿童", emoji: "🧒", unit: "u5" },
        { en: "one", zh: "一", emoji: "1️⃣", unit: "u5" },
        { en: "two", zh: "二", emoji: "2️⃣", unit: "u5" },
        { en: "three", zh: "三", emoji: "3️⃣", unit: "u5" },
        { en: "four", zh: "四", emoji: "4️⃣", unit: "u5" },
        { en: "five", zh: "五", emoji: "5️⃣", unit: "u5" },
        { en: "number", zh: "数字", emoji: "🔢", unit: "u5" },
        { en: "jeep", zh: "吉普车", emoji: "🚙", unit: "u5" },
        { en: "insect", zh: "昆虫", emoji: "🐛", unit: "u5", from: "letters" },
        { en: "ice cream", zh: "冰激凌", emoji: "🍦", unit: "u5", from: "letters" },
        { en: "jacket", zh: "夹克衫", emoji: "🧥", unit: "u5", from: "letters" },
        { en: "jump", zh: "跳", emoji: "🦘", unit: "u5", from: "letters" }
      ],
      parts: [
        { name: "A", words: ["team", "how many", "child", "one", "two", "three"] },
        { name: "B", words: ["four", "five", "number", "jeep", "insect"] },
        { name: "C", words: ["ice cream", "jacket", "jump"] }
      ],
      sentences: [
        { text: "How many boys? ___ boys.", answer: "Two", options: ["Two", "One", "Three"], zh: "有多少个男孩？两个男孩。" },
        { text: "How many children? ___.", answer: "Three", options: ["Three", "Five", "Four"], zh: "有多少个孩子？三个。" },
        { text: "What's your number? ___!", answer: "Five", options: ["Five", "Two", "Four"], zh: "你的号码是多少？五号！" },
        { text: "I'm ___.", answer: "three", options: ["three", "one", "five"], zh: "我是三号。" },
        { text: "A team of ___!", answer: "three", options: ["three", "one", "five"], zh: "一个三人团队！" },
        { text: "What's the number? ___.", answer: "one", options: ["one", "four", "five"], zh: "这是什么数字？一。" },
        { text: "Nice to meet ___!", answer: "you", options: ["you", "one", "team"], zh: "很高兴认识你！" },
        { text: "How many ___ are there in a team?", answer: "kids", options: ["kids", "books", "bags"], zh: "一个团队里有多少个孩子？" },
        { text: "One boy, two ___.", answer: "girls", options: ["girls", "boys", "teams"], zh: "一个男孩，两个女孩。" }
      ],
      spellWords: ["insect", "jacket", "jump", "jeep"],
      letters: { chars: ["i", "j"], examples: ["insect", "ice cream", "jacket", "jump"] },
      dialogue: [
        { speaker: "老师", en: "How many kids are there in a team?", zh: "一个团队里有多少个孩子？" },
        { speaker: "老师", en: "How many boys?", zh: "有多少个男孩？" },
        { speaker: "Ann", en: "Two boys.", zh: "两个男孩。" },
        { speaker: "老师", en: "How many children?", zh: "有多少个孩子？" },
        { speaker: "Ken", en: "Three.", zh: "三个。" },
        { speaker: "老师", en: "What's your number?", zh: "你的号码是多少？" },
        { speaker: "Ann", en: "Five!", zh: "五号！" },
        { speaker: "Ken", en: "I'm three.", zh: "我是三号。" },
        { speaker: "Ann", en: "Nice to meet you!", zh: "很高兴认识你！" },
        { speaker: "老师", en: "A team of three!", zh: "一个三人团队！" },
        { speaker: "老师", en: "Find the numbers in your group.", zh: "找出你小组中的数字。" },
        { speaker: "老师", en: "Can you find the numbers in your group?", zh: "你能找出你小组里的数字吗？" },
        { speaker: "大家", en: "One boy, two girls, three books...", zh: "一个男孩、两个女孩、三本书……" }
      ],
      instructions: [
        "Let's listen and act.", "Let's touch and say.", "Let's choose and say.",
        "Game time.", "Let's sing.", "Let's match and say.",
        "Find the numbers in your group."
      ],
      chants: [
        {
          title: "One, two, three, four, five", titleZh: "数数歌（课本歌曲）",
          lines: [
            { en: "One, two, three, four, five.", zh: "一、二、三、四、五。" },
            { en: "Five, four, three, two, one.", zh: "五、四、三、二、一。" },
            { en: "Counting is a lot of fun.", zh: "数数乐趣多。" },
            { en: "One is for fun. Two is for you.", zh: "一代表快乐，二代表你。" },
            { en: "Three is for me. Four is for more.", zh: "三代表我，四代表更多。" },
            { en: "Five is for smile.", zh: "五代表微笑。" }
          ]
        },
        {
          title: "A little insect", titleZh: "小昆虫（字母 chant）",
          lines: [
            { en: "A little insect, jump, jump, jump!", zh: "小小昆虫，跳，跳，跳！" },
            { en: "Jump over the ice cream, jump over the jacket,", zh: "跳过冰激凌，跳过夹克衫，" },
            { en: "jump into a jeep, to have a good sleep.", zh: "跳上吉普车，好好睡一觉。" }
          ]
        }
      ],
      project: [],
      selfAssessment: ["I can say numbers 1 to 5.", "I can count.", "I can find numbers around me."]
    },

    {
      id: "u6", no: 6,
      title: "Happy Birthday!", titleZh: "生日快乐！",
      question: "How old are you and your friends?",
      badge: { name: "生日小明星", emoji: "🎂" },
      words: [
        { en: "happy birthday", zh: "生日快乐", emoji: "🎂", unit: "u6" },
        { en: "how old", zh: "多大，几岁", emoji: "🎂", unit: "u6" },
        { en: "you", zh: "你；你们", emoji: "👉", unit: "u6" },
        { en: "six", zh: "六", emoji: "6️⃣", unit: "u6" },
        { en: "seven", zh: "七", emoji: "7️⃣", unit: "u6" },
        { en: "eight", zh: "八", emoji: "8️⃣", unit: "u6" },
        { en: "nine", zh: "九", emoji: "9️⃣", unit: "u6" },
        { en: "ten", zh: "十", emoji: "🔟", unit: "u6" },
        { en: "December", zh: "十二月", emoji: "📅", unit: "u6" },
        { en: "key", zh: "钥匙", emoji: "🔑", unit: "u6", from: "letters" },
        { en: "kite", zh: "风筝", emoji: "🪁", unit: "u6", from: "letters" },
        { en: "lock", zh: "锁", emoji: "🔒", unit: "u6", from: "letters" },
        { en: "lollipop", zh: "棒棒糖", emoji: "🍭", unit: "u6", from: "letters" },
        { en: "zoo", zh: "动物园", emoji: "🦁", unit: "u6" },
        { en: "door", zh: "门", emoji: "🚪", unit: "u6" },
        { en: "hat", zh: "帽子", emoji: "🎩", unit: "u6" },
        { en: "family", zh: "家人", emoji: "👨‍👩‍👧", unit: "u6" },
        { en: "friend", zh: "朋友", emoji: "🤝", unit: "u6" }
      ],
      parts: [
        { name: "A", words: ["happy birthday", "how old", "you", "six", "seven", "eight"] },
        { name: "B", words: ["nine", "ten", "December", "key", "kite", "lock"] },
        { name: "C", words: ["lollipop", "zoo", "door", "hat", "family", "friend"] }
      ],
      sentences: [
        { text: "How old are you? I'm ___.", answer: "seven", options: ["seven", "six", "ten"], zh: "你几岁？我七岁。" },
        { text: "How old are you? I'm ___.", answer: "six", options: ["six", "nine", "seven"], zh: "你几岁？我六岁。" },
        { text: "How old are you? I'm ___.", answer: "nine", options: ["nine", "eight", "six"], zh: "你几岁？我九岁。" },
        { text: "I'm ___ today.", answer: "eight", options: ["eight", "seven", "ten"], zh: "我今天八岁。" },
        { text: "We are ___!", answer: "Seven", options: ["Seven", "Six", "Ten"], zh: "我们七岁了！" },
        { text: "Happy ___!", answer: "birthday", options: ["birthday", "school", "team"], zh: "生日快乐！" },
        { text: "Buy some lollipops for you and ___.", answer: "me", options: ["me", "six", "key"], zh: "给你和我买些棒棒糖。" },
        { text: "Let's go to the ___.", answer: "zoo", options: ["zoo", "key", "nine"], zh: "我们去动物园吧。" },
        { text: "Lock the door and take the ___.", answer: "key", options: ["key", "kite", "ten"], zh: "锁好门，带上钥匙。" },
        { text: "Put on your hat and take your ___.", answer: "kite", options: ["kite", "lock", "six"], zh: "戴上帽子，带上风筝。" }
      ],
      spellWords: ["key", "kite", "lock", "lollipop"],
      letters: { chars: ["k", "l"], examples: ["key", "kite", "lock", "lollipop"] },
      dialogue: [
        { speaker: "Ken", en: "How old are you?", zh: "你几岁？" },
        { speaker: "Ann", en: "I'm seven.", zh: "我七岁。" },
        { speaker: "大家", en: "We are Seven!", zh: "我们七岁了！" },
        { speaker: "大家", en: "Happy birthday!", zh: "生日快乐！" },
        { speaker: "Li Wei", en: "I'm nine.", zh: "我九岁。" },
        { speaker: "Mike", en: "I'm six.", zh: "我六岁。" },
        { speaker: "Lucy", en: "I'm ten.", zh: "我十岁。" },
        { speaker: "Lin Hao", en: "I'm eight.", zh: "我八岁。" },
        { speaker: "老师", en: "Which number is missing?", zh: "哪个数字不见了？" },
        { speaker: "Ken", en: "Thank you.", zh: "谢谢你。" },
        { speaker: "大家", en: "Happy birthday, happy birthday.", zh: "生日快乐，生日快乐。" },
        { speaker: "老师", en: "Let's go to the zoo.", zh: "我们去动物园吧。" }
      ],
      instructions: [
        "Let's listen and act.", "Let's touch and say.", "Let's listen and write.",
        "Let's look and say.", "Let's sing.", "Let's count and say."
      ],
      chants: [
        {
          title: "Happy birthday", titleZh: "生日快乐（课本歌曲）",
          lines: [
            { en: "Happy birthday, happy birthday.", zh: "生日快乐，生日快乐。" },
            { en: "I am six, I am six.", zh: "我六岁了，我六岁了。" },
            { en: "Happy birthday, happy birthday.", zh: "生日快乐，生日快乐。" },
            { en: "I am seven, I am seven.", zh: "我七岁了，我七岁了。" }
          ]
        },
        {
          title: "Let's go to the zoo", titleZh: "我们去动物园（字母 chant）",
          lines: [
            { en: "Let's go to the zoo.", zh: "我们去动物园吧。" },
            { en: "Lock the door and take the key.", zh: "锁好门，带上钥匙。" },
            { en: "Buy some lollipops for you and me.", zh: "买一些棒棒糖，给你和我。" },
            { en: "Put on your hat and take your kite.", zh: "戴上帽子，带上风筝。" }
          ]
        }
      ],
      project: ["Make a poster about numbers.", "Numbers and me", "Name: ______", "My family", "I'm ______.", "My friends"],
      selfAssessment: ["I can say numbers 6 to 10.", "I can say my age.", "I can introduce myself and my friends."]
    }
  ]
};
