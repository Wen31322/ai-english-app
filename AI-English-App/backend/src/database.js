import Database from 'better-sqlite3'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DB_PATH = process.env.DB_PATH || join(__dirname, '..', 'english_learning.db')

let db

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema()
    seedIfEmpty()
    seedGaokao()
  }
  return db
}

function initSchema() {
  // Check if migration is needed (old CHECK constraint missing 'gaokao')
  const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='vocabulary_words'").get()
  if (tableInfo && !tableInfo.sql.includes('middle_school')) {
    console.log('  🔧 Migrating schema: normalizing level names...')
    // Step 1: create table WITHOUT CHECK, copy data, drop old
    db.exec(`
      CREATE TABLE vocabulary_words_tmp (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT NOT NULL,
        meaning TEXT NOT NULL,
        phonetic TEXT,
        level TEXT NOT NULL,
        example TEXT,
        example_cn TEXT,
        favorite INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );
      INSERT INTO vocabulary_words_tmp SELECT * FROM vocabulary_words;
      DROP TABLE vocabulary_words;
      ALTER TABLE vocabulary_words_tmp RENAME TO vocabulary_words;
    `)
    // Step 2: normalize level values (no CHECK to block us)
    db.prepare(`UPDATE vocabulary_words SET level = 'middle_school' WHERE level IN ('junior', 'middle_school')`).run()
    db.prepare(`UPDATE vocabulary_words SET level = 'gaokao' WHERE level = 'senior'`).run()
    db.prepare(`UPDATE vocabulary_words SET level = 'postgrad' WHERE level = 'kaoyan'`).run()
    // Step 3: recreate with proper CHECK
    db.exec(`
      CREATE TABLE vocabulary_words_final (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT NOT NULL,
        meaning TEXT NOT NULL,
        phonetic TEXT,
        level TEXT NOT NULL CHECK(level IN ('middle_school', 'gaokao', 'cet4', 'cet6', 'postgrad', 'ielts')),
        example TEXT,
        example_cn TEXT,
        favorite INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );
      INSERT INTO vocabulary_words_final SELECT * FROM vocabulary_words;
      DROP TABLE vocabulary_words;
      ALTER TABLE vocabulary_words_final RENAME TO vocabulary_words;
    `)
    db.exec(`CREATE INDEX IF NOT EXISTS idx_words_level ON vocabulary_words(level)`)
    db.exec(`CREATE INDEX IF NOT EXISTS idx_words_favorite ON vocabulary_words(favorite)`)
    db.exec(`CREATE INDEX IF NOT EXISTS idx_words_word ON vocabulary_words(word)`)
    console.log('  ✅ Migration complete')
    seedGaokao()
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS vocabulary_words (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL,
      meaning TEXT NOT NULL,
      phonetic TEXT,
      level TEXT NOT NULL CHECK(level IN ('middle_school', 'gaokao', 'cet4', 'cet6', 'postgrad', 'ielts')),
      example TEXT,
      example_cn TEXT,
      favorite INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_words_level ON vocabulary_words(level)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_words_favorite ON vocabulary_words(favorite)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_words_word ON vocabulary_words(word)`)

  // User authentication tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      word_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE CASCADE,
      UNIQUE(user_id, word_id)
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_uf_user ON user_favorites(user_id)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_uf_word ON user_favorites(word_id)`)
}

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) as count FROM vocabulary_words').get()
  if (count.count > 0) return

  console.log('  🌱 Seeding vocabulary database...')
  const insert = db.prepare(`
    INSERT INTO vocabulary_words (word, meaning, phonetic, level, example, example_cn)
    VALUES (@word, @meaning, @phonetic, @level, @example, @example_cn)
  `)

  const seedAll = db.transaction(() => {
    for (const w of WORD_SEEDS) {
      insert.run(w)
    }
  })

  seedAll()
  console.log(`  ✅ Seeded ${WORD_SEEDS.length} vocabulary words`)
}

function seedGaokao() {
  const gaokaoCount = db.prepare("SELECT COUNT(*) as count FROM vocabulary_words WHERE level = 'gaokao'").get()
  if (gaokaoCount.count > 0) return

  console.log('  🌱 Seeding gaokao vocabulary...')
  const insert = db.prepare(`
    INSERT INTO vocabulary_words (word, meaning, phonetic, level, example, example_cn)
    VALUES (@word, @meaning, @phonetic, @level, @example, @example_cn)
  `)
  const gaokaoWords = WORD_SEEDS.filter((w) => w.level === 'gaokao')
  const seedGaokaoTx = db.transaction(() => {
    for (const w of gaokaoWords) {
      insert.run(w)
    }
  })
  seedGaokaoTx()
  console.log(`  ✅ Seeded ${gaokaoWords.length} gaokao words`)
}

const WORD_SEEDS = [
  // ===== CET-4 (55 words) =====
  { word: 'abandon', meaning: '放弃；抛弃', phonetic: '/əˈbændən/', level: 'cet4', example: 'We should never abandon our dreams.', example_cn: '我们永远不应放弃梦想。' },
  { word: 'absorb', meaning: '吸收；吸引', phonetic: '/əbˈzɔːrb/', level: 'cet4', example: 'Plants absorb energy from the sun.', example_cn: '植物从太阳吸收能量。' },
  { word: 'academic', meaning: '学术的；学院的', phonetic: '/ˌækəˈdemɪk/', level: 'cet4', example: 'She has an impressive academic record.', example_cn: '她有令人印象深刻的学术成绩。' },
  { word: 'access', meaning: '通道；访问；获取', phonetic: '/ˈækses/', level: 'cet4', example: 'Students have free access to the library.', example_cn: '学生可以免费使用图书馆。' },
  { word: 'accompany', meaning: '陪伴；伴随', phonetic: '/əˈkʌmpəni/', level: 'cet4', example: 'She accompanied me to the hospital.', example_cn: '她陪我去医院。' },
  { word: 'accurate', meaning: '准确的；精确的', phonetic: '/ˈækjərət/', level: 'cet4', example: 'The data must be accurate and reliable.', example_cn: '数据必须准确可靠。' },
  { word: 'achieve', meaning: '实现；达到', phonetic: '/əˈtʃiːv/', level: 'cet4', example: 'He worked hard to achieve his goal.', example_cn: '他努力工作以实现目标。' },
  { word: 'acknowledge', meaning: '承认；感谢', phonetic: '/əkˈnɒlɪdʒ/', level: 'cet4', example: 'She acknowledged her mistake honestly.', example_cn: '她诚实地承认了错误。' },
  { word: 'adapt', meaning: '适应；改编', phonetic: '/əˈdæpt/', level: 'cet4', example: 'You need to adapt to the new environment.', example_cn: '你需要适应新环境。' },
  { word: 'adequate', meaning: '足够的；适当的', phonetic: '/ˈædɪkwət/', level: 'cet4', example: 'Make sure you have adequate sleep.', example_cn: '确保你有足够的睡眠。' },
  { word: 'adjust', meaning: '调整；适应', phonetic: '/əˈdʒʌst/', level: 'cet4', example: 'Please adjust the volume to a comfortable level.', example_cn: '请把音量调到舒适的水平。' },
  { word: 'admire', meaning: '钦佩；欣赏', phonetic: '/ədˈmaɪər/', level: 'cet4', example: 'I really admire your courage.', example_cn: '我非常钦佩你的勇气。' },
  { word: 'adopt', meaning: '采用；收养', phonetic: '/əˈdɒpt/', level: 'cet4', example: 'Many companies adopt new technologies quickly.', example_cn: '许多公司快速采用新技术。' },
  { word: 'advance', meaning: '前进；进步', phonetic: '/ədˈvɑːns/', level: 'cet4', example: 'Technology advances at a rapid pace.', example_cn: '技术以快速步伐前进。' },
  { word: 'affair', meaning: '事务；事件', phonetic: '/əˈfeər/', level: 'cet4', example: 'This is a private affair.', example_cn: '这是私人事务。' },
  { word: 'afford', meaning: '负担得起；提供', phonetic: '/əˈfɔːrd/', level: 'cet4', example: 'I cannot afford a new car right now.', example_cn: '我现在买不起新车。' },
  { word: 'aggressive', meaning: '侵略的；好斗的', phonetic: '/əˈɡresɪv/', level: 'cet4', example: 'Some dogs can be very aggressive.', example_cn: '有些狗可能非常具有攻击性。' },
  { word: 'alternative', meaning: '替代的；选择', phonetic: '/ɔːlˈtɜːrnətɪv/', level: 'cet4', example: 'We need to find an alternative solution.', example_cn: '我们需要找到替代方案。' },
  { word: 'amaze', meaning: '使惊奇', phonetic: '/əˈmeɪz/', level: 'cet4', example: 'Her performance amazed everyone.', example_cn: '她的表演令所有人惊叹。' },
  { word: 'analyze', meaning: '分析', phonetic: '/ˈænəlaɪz/', level: 'cet4', example: 'We need to analyze the data carefully.', example_cn: '我们需要仔细分析数据。' },
  { word: 'anniversary', meaning: '周年纪念日', phonetic: '/ˌænɪˈvɜːrsəri/', level: 'cet4', example: 'Today is our wedding anniversary.', example_cn: '今天是我们的结婚纪念日。' },
  { word: 'anxiety', meaning: '焦虑；忧虑', phonetic: '/æŋˈzaɪəti/', level: 'cet4', example: 'She felt anxiety before the exam.', example_cn: '她在考试前感到焦虑。' },
  { word: 'apparent', meaning: '明显的；表面的', phonetic: '/əˈpærənt/', level: 'cet4', example: 'It became apparent that he was lying.', example_cn: '很明显他在撒谎。' },
  { word: 'appeal', meaning: '呼吁；吸引', phonetic: '/əˈpiːl/', level: 'cet4', example: 'The idea appeals to many young people.', example_cn: '这个想法吸引了许多年轻人。' },
  { word: 'appetite', meaning: '胃口；食欲', phonetic: '/ˈæpɪtaɪt/', level: 'cet4', example: 'I have a good appetite today.', example_cn: '我今天胃口很好。' },
  { word: 'apply', meaning: '申请；应用', phonetic: '/əˈplaɪ/', level: 'cet4', example: 'I will apply for this job.', example_cn: '我会申请这份工作。' },
  { word: 'appreciate', meaning: '欣赏；感激', phonetic: '/əˈpriːʃieɪt/', level: 'cet4', example: 'I really appreciate your help.', example_cn: '我非常感谢你的帮助。' },
  { word: 'approach', meaning: '方法；接近', phonetic: '/əˈprəʊtʃ/', level: 'cet4', example: 'We need a new approach to solve this problem.', example_cn: '我们需要一个新方法来解决这个问题。' },
  { word: 'approve', meaning: '批准；赞成', phonetic: '/əˈpruːv/', level: 'cet4', example: 'The manager approved my request.', example_cn: '经理批准了我的请求。' },
  { word: 'argue', meaning: '争论；辩论', phonetic: '/ˈɑːrɡjuː/', level: 'cet4', example: 'They often argue about small things.', example_cn: '他们经常为小事争论。' },
  { word: 'arrange', meaning: '安排；整理', phonetic: '/əˈreɪndʒ/', level: 'cet4', example: 'I will arrange a meeting for tomorrow.', example_cn: '我会安排明天的会议。' },
  { word: 'assume', meaning: '假设；承担', phonetic: '/əˈsjuːm/', level: 'cet4', example: 'I assume you have finished the work.', example_cn: '我假设你已经完成了工作。' },
  { word: 'atmosphere', meaning: '气氛；大气', phonetic: '/ˈætməsfɪər/', level: 'cet4', example: 'The atmosphere in the room was tense.', example_cn: '房间里的气氛很紧张。' },
  { word: 'attach', meaning: '附上；连接', phonetic: '/əˈtætʃ/', level: 'cet4', example: 'Please attach your photo to the form.', example_cn: '请将照片附在表格上。' },
  { word: 'attempt', meaning: '尝试；企图', phonetic: '/əˈtempt/', level: 'cet4', example: 'He made an attempt to break the record.', example_cn: '他尝试打破纪录。' },
  { word: 'attitude', meaning: '态度；看法', phonetic: '/ˈætɪtjuːd/', level: 'cet4', example: 'A positive attitude helps you succeed.', example_cn: '积极的态度有助于成功。' },
  { word: 'attract', meaning: '吸引', phonetic: '/əˈtrækt/', level: 'cet4', example: 'The new movie attracted a large audience.', example_cn: '这部新电影吸引了大量观众。' },
  { word: 'available', meaning: '可用的；有空的', phonetic: '/əˈveɪləbl/', level: 'cet4', example: 'Are you available this afternoon?', example_cn: '你今天下午有空吗？' },
  { word: 'average', meaning: '平均的；普通的', phonetic: '/ˈævərɪdʒ/', level: 'cet4', example: 'The average score in the class was 75.', example_cn: '班级平均分是75。' },
  { word: 'avoid', meaning: '避免；回避', phonetic: '/əˈvɔɪd/', level: 'cet4', example: 'Try to avoid making the same mistake.', example_cn: '尽量避免犯同样的错误。' },
  { word: 'balance', meaning: '平衡；余额', phonetic: '/ˈbæləns/', level: 'cet4', example: 'You need to balance work and life.', example_cn: '你需要平衡工作和生活。' },
  { word: 'barrier', meaning: '障碍；屏障', phonetic: '/ˈbæriər/', level: 'cet4', example: 'Language is often a barrier to communication.', example_cn: '语言通常是沟通的障碍。' },
  { word: 'behavior', meaning: '行为；举止', phonetic: '/bɪˈheɪvjər/', level: 'cet4', example: 'His behavior at the party was inappropriate.', example_cn: '他在聚会上的行为不合适。' },
  { word: 'benefit', meaning: '利益；好处', phonetic: '/ˈbenɪfɪt/', level: 'cet4', example: 'Exercise has many health benefits.', example_cn: '锻炼对健康有很多好处。' },
  { word: 'broadcast', meaning: '广播；播送', phonetic: '/ˈbrɔːdkæst/', level: 'cet4', example: 'The news will be broadcast at 7pm.', example_cn: '新闻将在晚上7点播出。' },
  { word: 'budget', meaning: '预算', phonetic: '/ˈbʌdʒɪt/', level: 'cet4', example: 'We need to stay within our budget.', example_cn: '我们需要控制在预算范围内。' },
  { word: 'burden', meaning: '负担；重担', phonetic: '/ˈbɜːrdn/', level: 'cet4', example: 'The heavy workload is a burden for many students.', example_cn: '繁重的学业对许多学生是一种负担。' },
  { word: 'capable', meaning: '有能力的', phonetic: '/ˈkeɪpəbl/', level: 'cet4', example: 'She is capable of handling difficult tasks.', example_cn: '她有能力处理困难的任务。' },
  { word: 'capture', meaning: '捕获；俘获', phonetic: '/ˈkæptʃər/', level: 'cet4', example: 'The photographer captured a beautiful moment.', example_cn: '摄影师捕捉到了一个美丽的瞬间。' },
  { word: 'challenge', meaning: '挑战', phonetic: '/ˈtʃælɪndʒ/', level: 'cet4', example: 'This project is a real challenge.', example_cn: '这个项目是一个真正的挑战。' },
  { word: 'channel', meaning: '渠道；频道', phonetic: '/ˈtʃænl/', level: 'cet4', example: 'We communicate through various channels.', example_cn: '我们通过各种渠道沟通。' },
  { word: 'character', meaning: '性格；角色', phonetic: '/ˈkærəktər/', level: 'cet4', example: 'Honesty is an important character trait.', example_cn: '诚实是重要的性格特征。' },
  { word: 'circumstance', meaning: '环境；情况', phonetic: '/ˈsɜːrkəmstæns/', level: 'cet4', example: 'Under no circumstance should you give up.', example_cn: '任何情况下都不应该放弃。' },
  { word: 'claim', meaning: '声称；要求', phonetic: '/kleɪm/', level: 'cet4', example: 'He claims to have finished the report.', example_cn: '他声称已经完成了报告。' },
  { word: 'colleague', meaning: '同事', phonetic: '/ˈkɒliːɡ/', level: 'cet4', example: 'I discussed the plan with my colleagues.', example_cn: '我和同事讨论了计划。' },

  // ===== CET-6 (50 words) =====
  { word: 'abolish', meaning: '废除；取消', phonetic: '/əˈbɒlɪʃ/', level: 'cet6', example: 'The government decided to abolish the outdated law.', example_cn: '政府决定废除这项过时的法律。' },
  { word: 'absurd', meaning: '荒谬的；可笑的', phonetic: '/əbˈsɜːrd/', level: 'cet6', example: 'It seems absurd to blame the victims.', example_cn: '责怪受害者似乎很荒谬。' },
  { word: 'abundance', meaning: '丰富；充裕', phonetic: '/əˈbʌndəns/', level: 'cet6', example: 'The region has an abundance of natural resources.', example_cn: '该地区拥有丰富的自然资源。' },
  { word: 'commodity', meaning: '商品；日用品', phonetic: '/kəˈmɒdəti/', level: 'cet6', example: 'Oil is one of the most traded commodities.', example_cn: '石油是交易量最大的商品之一。' },
  { word: 'compatible', meaning: '兼容的；合得来的', phonetic: '/kəmˈpætəbl/', level: 'cet6', example: 'The software is compatible with Windows.', example_cn: '该软件与Windows兼容。' },
  { word: 'compensate', meaning: '补偿；赔偿', phonetic: '/ˈkɒmpenseɪt/', level: 'cet6', example: 'The company will compensate for the damage.', example_cn: '公司将赔偿损失。' },
  { word: 'comply', meaning: '遵守；服从', phonetic: '/kəmˈplaɪ/', level: 'cet6', example: 'All employees must comply with the rules.', example_cn: '所有员工必须遵守规则。' },
  { word: 'compulsory', meaning: '强制的；必修的', phonetic: '/kəmˈpʌlsəri/', level: 'cet6', example: 'English is a compulsory subject in most schools.', example_cn: '英语在大多数学校是必修科目。' },
  { word: 'conceive', meaning: '构思；设想', phonetic: '/kənˈsiːv/', level: 'cet6', example: 'She conceived the idea for the business plan.', example_cn: '她构思了商业计划的想法。' },
  { word: 'confine', meaning: '限制；局限', phonetic: '/kənˈfaɪn/', level: 'cet6', example: 'Do not confine yourself to one approach.', example_cn: '不要把自己局限在一种方法里。' },
  { word: 'conform', meaning: '遵守；符合', phonetic: '/kənˈfɔːrm/', level: 'cet6', example: 'Products must conform to safety standards.', example_cn: '产品必须符合安全标准。' },
  { word: 'conscientious', meaning: '认真的；尽责的', phonetic: '/ˌkɒnʃiˈenʃəs/', level: 'cet6', example: 'She is a conscientious student.', example_cn: '她是一个认真的学生。' },
  { word: 'consolidate', meaning: '巩固；合并', phonetic: '/kənˈsɒlɪdeɪt/', level: 'cet6', example: 'We need to consolidate what we have learned.', example_cn: '我们需要巩固所学知识。' },
  { word: 'conspicuous', meaning: '显眼的；引人注目的', phonetic: '/kənˈspɪkjuəs/', level: 'cet6', example: 'Her bright red coat was very conspicuous.', example_cn: '她鲜红的外套非常引人注目。' },
  { word: 'contaminate', meaning: '污染；弄脏', phonetic: '/kənˈtæmɪneɪt/', level: 'cet6', example: 'The river was contaminated by factory waste.', example_cn: '这条河被工厂废弃物污染了。' },
  { word: 'contradict', meaning: '矛盾；反驳', phonetic: '/ˌkɒntrəˈdɪkt/', level: 'cet6', example: 'Your actions contradict your words.', example_cn: '你的行动与言辞相矛盾。' },
  { word: 'controversy', meaning: '争论；争议', phonetic: '/ˈkɒntrəvɜːrsi/', level: 'cet6', example: 'The proposal caused much controversy.', example_cn: '这个提议引起了很多争议。' },
  { word: 'converge', meaning: '汇聚；集中', phonetic: '/kənˈvɜːrdʒ/', level: 'cet6', example: 'All paths converge at the main square.', example_cn: '所有道路都在主广场汇聚。' },
  { word: 'criterion', meaning: '标准；准则', phonetic: '/kraɪˈtɪəriən/', level: 'cet6', example: 'What criterion do you use to judge?', example_cn: '你用什么标准来判断？' },
  { word: 'crucial', meaning: '关键的；决定性的', phonetic: '/ˈkruːʃl/', level: 'cet6', example: 'This decision is crucial for our future.', example_cn: '这个决定对我们的未来至关重要。' },
  { word: 'cumulative', meaning: '累积的', phonetic: '/ˈkjuːmjʊlətɪv/', level: 'cet6', example: 'Learning has a cumulative effect over time.', example_cn: '学习随时间有累积效应。' },
  { word: 'degrade', meaning: '降级；退化', phonetic: '/dɪˈɡreɪd/', level: 'cet6', example: 'Do not degrade yourself by cheating.', example_cn: '不要因作弊而贬低自己。' },
  { word: 'deprive', meaning: '剥夺；使丧失', phonetic: '/dɪˈpraɪv/', level: 'cet6', example: 'No one should deprive you of your rights.', example_cn: '没有人应该剥夺你的权利。' },
  { word: 'deteriorate', meaning: '恶化；退化', phonetic: '/dɪˈtɪəriəreɪt/', level: 'cet6', example: 'His health began to deteriorate rapidly.', example_cn: '他的健康状况开始迅速恶化。' },
  { word: 'dilemma', meaning: '困境；进退两难', phonetic: '/dɪˈlemə/', level: 'cet6', example: 'She faced a dilemma between work and family.', example_cn: '她在工作和家庭之间面临两难选择。' },
  { word: 'diminish', meaning: '减少；缩小', phonetic: '/dɪˈmɪnɪʃ/', level: 'cet6', example: 'The pain will gradually diminish.', example_cn: '疼痛会逐渐减轻。' },
  { word: 'discriminate', meaning: '歧视；区分', phonetic: '/dɪˈskrɪmɪneɪt/', level: 'cet6', example: 'It is wrong to discriminate against anyone.', example_cn: '歧视任何人都是错误的。' },
  { word: 'disperse', meaning: '分散；驱散', phonetic: '/dɪˈspɜːrs/', level: 'cet6', example: 'The crowd began to disperse slowly.', example_cn: '人群开始慢慢散去。' },
  { word: 'dominate', meaning: '统治；支配', phonetic: '/ˈdɒmɪneɪt/', level: 'cet6', example: 'The large companies dominate the market.', example_cn: '大公司主导着市场。' },
  { word: 'elaborate', meaning: '详细的；精心制作的', phonetic: '/ɪˈlæbərət/', level: 'cet6', example: 'Please elaborate on your proposal.', example_cn: '请详细说明你的提议。' },
  { word: 'eliminate', meaning: '消除；淘汰', phonetic: '/ɪˈlɪmɪneɪt/', level: 'cet6', example: 'We must eliminate all sources of error.', example_cn: '我们必须消除所有错误来源。' },
  { word: 'embarrass', meaning: '使尴尬', phonetic: '/ɪmˈbærəs/', level: 'cet6', example: 'His question embarrassed me a little.', example_cn: '他的问题让我有点尴尬。' },
  { word: 'enhance', meaning: '提高；增强', phonetic: '/ɪnˈhæns/', level: 'cet6', example: 'Reading can enhance your vocabulary.', example_cn: '阅读可以增强你的词汇量。' },
  { word: 'enormous', meaning: '巨大的', phonetic: '/ɪˈnɔːrməs/', level: 'cet6', example: 'The project required an enormous effort.', example_cn: '这个项目需要巨大的努力。' },
  { word: 'enthusiasm', meaning: '热情；热心', phonetic: '/ɪnˈθjuːziæzəm/', level: 'cet6', example: 'He shows great enthusiasm for learning.', example_cn: '他对学习表现出极大的热情。' },
  { word: 'evaluate', meaning: '评估；评价', phonetic: '/ɪˈvæljueɪt/', level: 'cet6', example: 'We need to evaluate the results carefully.', example_cn: '我们需要仔细评估结果。' },
  { word: 'eventually', meaning: '最终；终于', phonetic: '/ɪˈventʃuəli/', level: 'cet6', example: 'Eventually, all your hard work will pay off.', example_cn: '最终，你所有的努力都会有回报。' },
  { word: 'exaggerate', meaning: '夸张；夸大', phonetic: '/ɪɡˈzædʒəreɪt/', level: 'cet6', example: 'Do not exaggerate the difficulties.', example_cn: '不要夸大困难。' },
  { word: 'extinguish', meaning: '熄灭；扑灭', phonetic: '/ɪkˈstɪŋɡwɪʃ/', level: 'cet6', example: 'Firefighters quickly extinguished the fire.', example_cn: '消防员迅速扑灭了火。' },
  { word: 'fluctuate', meaning: '波动；变动', phonetic: '/ˈflʌktʃueɪt/', level: 'cet6', example: 'Stock prices fluctuate every day.', example_cn: '股票价格每天波动。' },
  { word: 'friction', meaning: '摩擦；冲突', phonetic: '/ˈfrɪkʃn/', level: 'cet6', example: 'There is some friction between the two teams.', example_cn: '两个团队之间有些摩擦。' },
  { word: 'fulfill', meaning: '实现；履行', phonetic: '/fʊlˈfɪl/', level: 'cet6', example: 'I want to fulfill my potential.', example_cn: '我想发挥我的潜力。' },
  { word: 'generous', meaning: '慷慨的；大方的', phonetic: '/ˈdʒenərəs/', level: 'cet6', example: 'He is very generous with his time.', example_cn: '他非常慷慨地付出时间。' },
  { word: 'genuine', meaning: '真正的；真诚的', phonetic: '/ˈdʒenjuɪn/', level: 'cet6', example: 'She showed genuine concern for others.', example_cn: '她表现出对他人的真诚关心。' },
  { word: 'guarantee', meaning: '保证；担保', phonetic: '/ˌɡærənˈtiː/', level: 'cet6', example: 'There is no guarantee of success.', example_cn: '成功没有保证。' },
  { word: 'identical', meaning: '相同的；同一的', phonetic: '/aɪˈdentɪkl/', level: 'cet6', example: 'The two copies are identical.', example_cn: '这两份副本完全相同。' },
  { word: 'implement', meaning: '实施；执行', phonetic: '/ˈɪmplɪment/', level: 'cet6', example: 'We need to implement the new policy.', example_cn: '我们需要实施新政策。' },
  { word: 'incentive', meaning: '激励；动机', phonetic: '/ɪnˈsentɪv/', level: 'cet6', example: 'Bonuses provide an incentive to work harder.', example_cn: '奖金提供了更努力工作的动力。' },
  { word: 'inevitable', meaning: '不可避免的', phonetic: '/ɪnˈevɪtəbl/', level: 'cet6', example: 'Change is an inevitable part of life.', example_cn: '变化是生活中不可避免的一部分。' },
  { word: 'infrastructure', meaning: '基础设施', phonetic: '/ˈɪnfrəstrʌktʃər/', level: 'cet6', example: 'The city is investing in new infrastructure.', example_cn: '该市正在投资新的基础设施。' },

  // ===== 考研 (50 words) =====
  { word: 'predominant', meaning: '主要的；占主导的', phonetic: '/prɪˈdɒmɪnənt/', level: 'postgrad', example: 'The predominant view among experts is optimistic.', example_cn: '专家的主流观点是乐观的。' },
  { word: 'scrutiny', meaning: '仔细审查；监督', phonetic: '/ˈskruːtəni/', level: 'postgrad', example: 'The proposal is under close scrutiny.', example_cn: '该提案正受到仔细审查。' },
  { word: 'sophisticated', meaning: '复杂精密的；老练的', phonetic: '/səˈfɪstɪkeɪtɪd/', level: 'postgrad', example: 'The software uses a sophisticated algorithm.', example_cn: '该软件使用了精密的算法。' },
  { word: 'ambiguous', meaning: '模棱两可的；含糊的', phonetic: '/æmˈbɪɡjuəs/', level: 'postgrad', example: 'The statement was deliberately ambiguous.', example_cn: '这个声明故意含糊其辞。' },
  { word: 'anonymous', meaning: '匿名的', phonetic: '/əˈnɒnɪməs/', level: 'postgrad', example: 'The donation was made by an anonymous donor.', example_cn: '这笔捐款由一位匿名捐赠者提供。' },
  { word: 'articulate', meaning: '清晰表达的；口才好的', phonetic: '/ɑːrˈtɪkjuleɪt/', level: 'postgrad', example: 'She is very articulate in expressing her ideas.', example_cn: '她非常善于表达自己的想法。' },
  { word: 'assertive', meaning: '自信的；果断的', phonetic: '/əˈsɜːrtɪv/', level: 'postgrad', example: 'You need to be more assertive in meetings.', example_cn: '在会议上你需要更加果断。' },
  { word: 'benevolent', meaning: '仁慈的；慈善的', phonetic: '/bəˈnevələnt/', level: 'postgrad', example: 'The benevolent organization helps the poor.', example_cn: '这个慈善组织帮助穷人。' },
  { word: 'circumvent', meaning: '规避；绕过', phonetic: '/ˌsɜːrkəmˈvent/', level: 'postgrad', example: 'Some try to circumvent the regulations.', example_cn: '有人试图规避规定。' },
  { word: 'coherent', meaning: '连贯的；一致的', phonetic: '/kəʊˈhɪərənt/', level: 'postgrad', example: 'Your argument needs to be more coherent.', example_cn: '你的论点需要更加连贯。' },
  { word: 'complacent', meaning: '自满的；得意的', phonetic: '/kəmˈpleɪsnt/', level: 'postgrad', example: 'We cannot afford to be complacent.', example_cn: '我们不能自满。' },
  { word: 'concise', meaning: '简洁的；简明的', phonetic: '/kənˈsaɪs/', level: 'postgrad', example: 'Please give a concise summary of the report.', example_cn: '请简明扼要地总结报告。' },
  { word: 'condone', meaning: '宽恕；纵容', phonetic: '/kənˈdəʊn/', level: 'postgrad', example: 'We should not condone cheating in any form.', example_cn: '我们不应纵容任何形式的作弊。' },
  { word: 'consensus', meaning: '共识；一致意见', phonetic: '/kənˈsensəs/', level: 'postgrad', example: 'The committee reached a consensus on the issue.', example_cn: '委员会就该问题达成了共识。' },
  { word: 'contemplate', meaning: '沉思；考虑', phonetic: '/ˈkɒntəmpleɪt/', level: 'postgrad', example: 'She contemplated the meaning of life.', example_cn: '她沉思生命的意义。' },
  { word: 'cynical', meaning: '愤世嫉俗的；怀疑的', phonetic: '/ˈsɪnɪkl/', level: 'postgrad', example: 'His cynical attitude pushes people away.', example_cn: '他愤世嫉俗的态度让人疏远。' },
  { word: 'decisive', meaning: '决定性的；果断的', phonetic: '/dɪˈsaɪsɪv/', level: 'postgrad', example: 'A decisive leader makes quick decisions.', example_cn: '果断的领导者快速做出决定。' },
  { word: 'defiance', meaning: '违抗；蔑视', phonetic: '/dɪˈfaɪəns/', level: 'postgrad', example: 'He acted in defiance of the rules.', example_cn: '他违抗规则行事。' },
  { word: 'delineate', meaning: '描绘；描述', phonetic: '/dɪˈlɪnieɪt/', level: 'postgrad', example: 'The report delineates the key issues.', example_cn: '报告描述了关键问题。' },
  { word: 'depreciate', meaning: '贬值；贬低', phonetic: '/dɪˈpriːʃieɪt/', level: 'postgrad', example: 'New cars depreciate quickly in value.', example_cn: '新车贬值很快。' },
  { word: 'diligent', meaning: '勤奋的；勤勉的', phonetic: '/ˈdɪlɪdʒənt/', level: 'postgrad', example: 'She is a diligent student who never gives up.', example_cn: '她是一个勤奋的学生，从不放弃。' },
  { word: 'discrepancy', meaning: '差异；不一致', phonetic: '/dɪsˈkrepənsi/', level: 'postgrad', example: 'There is a discrepancy in the two reports.', example_cn: '两份报告存在差异。' },
  { word: 'elicit', meaning: '引出；诱出', phonetic: '/ɪˈlɪsɪt/', level: 'postgrad', example: 'The teacher tried to elicit responses from students.', example_cn: '老师试图引发学生的反馈。' },
  { word: 'eloquent', meaning: '雄辩的；有口才的', phonetic: '/ˈeləkwənt/', level: 'postgrad', example: 'She gave an eloquent speech at the ceremony.', example_cn: '她在典礼上发表了雄辩的演讲。' },
  { word: 'empirical', meaning: '经验主义的；实证的', phonetic: '/ɪmˈpɪrɪkl/', level: 'postgrad', example: 'The theory needs empirical evidence.', example_cn: '这个理论需要实证证据。' },
  { word: 'endeavor', meaning: '努力；尽力', phonetic: '/ɪnˈdevər/', level: 'postgrad', example: 'We wish you success in your future endeavors.', example_cn: '祝你未来的努力取得成功。' },
  { word: 'exacerbate', meaning: '加剧；恶化', phonetic: '/ɪɡˈzæsərbeɪt/', level: 'postgrad', example: 'The drought exacerbated the food shortage.', example_cn: '干旱加剧了食物短缺。' },
  { word: 'explicit', meaning: '明确的；清楚的', phonetic: '/ɪkˈsplɪsɪt/', level: 'postgrad', example: 'The instructions are very explicit.', example_cn: '这些说明非常明确。' },
  { word: 'feasible', meaning: '可行的', phonetic: '/ˈfiːzəbl/', level: 'postgrad', example: 'Is this plan financially feasible?', example_cn: '这个计划在财务上可行吗？' },
  { word: 'grievance', meaning: '不满；抱怨', phonetic: '/ˈɡriːvəns/', level: 'postgrad', example: 'Workers voiced their grievances to management.', example_cn: '工人们向管理层表达了不满。' },
  { word: 'hierarchy', meaning: '等级制度；层次', phonetic: '/ˈhaɪərɑːrki/', level: 'postgrad', example: 'The company has a strict hierarchy.', example_cn: '公司有严格的等级制度。' },
  { word: 'hypothetical', meaning: '假设的', phonetic: '/ˌhaɪpəˈθetɪkl/', level: 'postgrad', example: 'Let us consider a hypothetical situation.', example_cn: '让我们考虑一个假设的情况。' },
  { word: 'imminent', meaning: '即将发生的；迫在眉睫的', phonetic: '/ˈɪmɪnənt/', level: 'postgrad', example: 'A storm is imminent.', example_cn: '暴风雨即将来临。' },
  { word: 'impartial', meaning: '公正的；不偏不倚的', phonetic: '/ɪmˈpɑːrʃl/', level: 'postgrad', example: 'A judge must be impartial.', example_cn: '法官必须公正。' },
  { word: 'impetus', meaning: '动力；推动力', phonetic: '/ˈɪmpɪtəs/', level: 'postgrad', example: 'The new policy gave impetus to economic growth.', example_cn: '新政策为经济增长提供了动力。' },
  { word: 'implicit', meaning: '含蓄的；隐含的', phonetic: '/ɪmˈplɪsɪt/', level: 'postgrad', example: 'There was an implicit threat in his words.', example_cn: '他的话里隐含着威胁。' },
  { word: 'indigenous', meaning: '本土的；土著的', phonetic: '/ɪnˈdɪdʒənəs/', level: 'postgrad', example: 'They preserve indigenous cultural traditions.', example_cn: '他们保护本土文化传统。' },
  { word: 'indignant', meaning: '愤慨的；愤怒的', phonetic: '/ɪnˈdɪɡnənt/', level: 'postgrad', example: 'She was indignant at the unfair treatment.', example_cn: '她对不公平的待遇感到愤慨。' },
  { word: 'inherent', meaning: '固有的；内在的', phonetic: '/ɪnˈhɪərənt/', level: 'postgrad', example: 'Risk is inherent in every investment.', example_cn: '每项投资都有内在风险。' },
  { word: 'integrity', meaning: '正直；完整', phonetic: '/ɪnˈteɡrəti/', level: 'postgrad', example: 'He is a man of great integrity.', example_cn: '他是一个非常正直的人。' },
  { word: 'intervene', meaning: '干预；介入', phonetic: '/ˌɪntərˈviːn/', level: 'postgrad', example: 'The government had to intervene in the crisis.', example_cn: '政府不得不干预这场危机。' },
  { word: 'intricate', meaning: '错综复杂的', phonetic: '/ˈɪntrɪkət/', level: 'postgrad', example: 'The watch has an intricate mechanism.', example_cn: '这只手表有复杂的机械装置。' },
  { word: 'legitimate', meaning: '合法的；正当的', phonetic: '/lɪˈdʒɪtɪmət/', level: 'postgrad', example: 'He had a legitimate reason for being late.', example_cn: '他迟到有正当理由。' },
  { word: 'manifest', meaning: '表明；明显的', phonetic: '/ˈmænɪfest/', level: 'postgrad', example: 'His anxiety manifested in physical symptoms.', example_cn: '他的焦虑表现为身体症状。' },
  { word: 'negligible', meaning: '可忽略不计的', phonetic: '/ˈneɡlɪdʒəbl/', level: 'postgrad', example: 'The difference is negligible.', example_cn: '这个差异可以忽略不计。' },
  { word: 'notorious', meaning: '臭名昭著的', phonetic: '/nəʊˈtɔːriəs/', level: 'postgrad', example: 'The city is notorious for its traffic jams.', example_cn: '这座城市以交通堵塞而闻名。' },
  { word: 'obsolete', meaning: '过时的；淘汰的', phonetic: '/ˈɒbsəliːt/', level: 'postgrad', example: 'This technology is becoming obsolete.', example_cn: '这项技术正在变得过时。' },
  { word: 'paradox', meaning: '悖论；矛盾', phonetic: '/ˈpærədɒks/', level: 'postgrad', example: 'It is a paradox that less is often more.', example_cn: '少即是多，这是一个悖论。' },
  { word: 'perpetual', meaning: '永久的；持续的', phonetic: '/pərˈpetʃuəl/', level: 'postgrad', example: 'She lived in a state of perpetual anxiety.', example_cn: '她生活在持续的焦虑状态中。' },
  { word: 'plausible', meaning: '看似合理的', phonetic: '/ˈplɔːzəbl/', level: 'postgrad', example: 'His explanation sounds plausible.', example_cn: '他的解释听起来合理。' },

  // ===== 高考 (50 words) =====
  { word: 'ability', meaning: '能力；才能', phonetic: '/əˈbɪləti/', level: 'gaokao', example: 'She has the ability to learn quickly.', example_cn: '她有快速学习的能力。' },
  { word: 'abroad', meaning: '在国外；到国外', phonetic: '/əˈbrɔːd/', level: 'gaokao', example: 'He dreams of studying abroad.', example_cn: '他梦想出国留学。' },
  { word: 'absence', meaning: '缺席；不在', phonetic: '/ˈæbsəns/', level: 'gaokao', example: 'His absence was noticed by everyone.', example_cn: '每个人都注意到了他的缺席。' },
  { word: 'absolute', meaning: '绝对的；完全的', phonetic: '/ˈæbsəluːt/', level: 'gaokao', example: 'I have absolute confidence in you.', example_cn: '我对你有绝对的信心。' },
  { word: 'abstract', meaning: '抽象的；摘要', phonetic: '/ˈæbstrækt/', level: 'gaokao', example: 'The concept is too abstract for beginners.', example_cn: '这个概念对初学者来说太抽象了。' },
  { word: 'accelerate', meaning: '加速；促进', phonetic: '/əkˈseləreɪt/', level: 'gaokao', example: 'The car accelerated smoothly.', example_cn: '汽车平稳加速。' },
  { word: 'accessible', meaning: '可接近的；可进入的', phonetic: '/əkˈsesəbl/', level: 'gaokao', example: 'The building is accessible to wheelchair users.', example_cn: '这座建筑对轮椅使用者是可进入的。' },
  { word: 'accomplish', meaning: '完成；实现', phonetic: '/əˈkʌmplɪʃ/', level: 'gaokao', example: 'She accomplished her goal ahead of time.', example_cn: '她提前完成了目标。' },
  { word: 'accordingly', meaning: '相应地；因此', phonetic: '/əˈkɔːrdɪŋli/', level: 'gaokao', example: 'The situation changed and we acted accordingly.', example_cn: '情况变了，我们相应地采取了行动。' },
  { word: 'acquire', meaning: '获得；学到', phonetic: '/əˈkwaɪər/', level: 'gaokao', example: 'It takes time to acquire a new skill.', example_cn: '获得一项新技能需要时间。' },
  { word: 'administration', meaning: '管理；行政', phonetic: '/ədˌmɪnɪˈstreɪʃn/', level: 'gaokao', example: 'The school administration supports the program.', example_cn: '学校行政部门支持这个项目。' },
  { word: 'adolescent', meaning: '青少年', phonetic: '/ˌædəˈlesnt/', level: 'gaokao', example: 'Adolescents go through many changes.', example_cn: '青少年经历许多变化。' },
  { word: 'affection', meaning: '喜爱；感情', phonetic: '/əˈfekʃn/', level: 'gaokao', example: 'She shows great affection for her students.', example_cn: '她对学生们表现出极大的喜爱。' },
  { word: 'agriculture', meaning: '农业；农学', phonetic: '/ˈæɡrɪkʌltʃər/', level: 'gaokao', example: 'Agriculture is vital to the economy.', example_cn: '农业对经济至关重要。' },
  { word: 'allocate', meaning: '分配；拨出', phonetic: '/ˈæləkeɪt/', level: 'gaokao', example: 'The government allocated funds for education.', example_cn: '政府为教育拨出了资金。' },
  { word: 'altitude', meaning: '海拔；高度', phonetic: '/ˈæltɪtjuːd/', level: 'gaokao', example: 'The plane is flying at a high altitude.', example_cn: '飞机在高海拔飞行。' },
  { word: 'ambitious', meaning: '有雄心的；野心勃勃的', phonetic: '/æmˈbɪʃəs/', level: 'gaokao', example: 'She is an ambitious young professional.', example_cn: '她是一位有雄心的年轻专业人士。' },
  { word: 'announce', meaning: '宣布；通告', phonetic: '/əˈnaʊns/', level: 'gaokao', example: 'The president announced his resignation.', example_cn: '总统宣布辞职。' },
  { word: 'appetite', meaning: '胃口；食欲', phonetic: '/ˈæpɪtaɪt/', level: 'gaokao', example: 'Exercise gives me a good appetite.', example_cn: '锻炼让我胃口好。' },
  { word: 'appliance', meaning: '电器；器具', phonetic: '/əˈplaɪəns/', level: 'gaokao', example: 'Kitchen appliances make cooking easier.', example_cn: '厨房电器使烹饪更容易。' },
  { word: 'applicant', meaning: '申请人', phonetic: '/ˈæplɪkənt/', level: 'gaokao', example: 'The applicant has excellent qualifications.', example_cn: '申请人有出色的资历。' },
  { word: 'appointment', meaning: '约会；任命', phonetic: '/əˈpɔɪntmənt/', level: 'gaokao', example: 'I have a doctor appointment at 3pm.', example_cn: '我下午3点有医生预约。' },
  { word: 'architecture', meaning: '建筑；建筑学', phonetic: '/ˈɑːrkɪtektʃər/', level: 'gaokao', example: 'The architecture of this building is unique.', example_cn: '这座建筑的风格很独特。' },
  { word: 'associate', meaning: '联系；关联', phonetic: '/əˈsəʊʃieɪt/', level: 'gaokao', example: 'People often associate red with danger.', example_cn: '人们常把红色和危险联系在一起。' },
  { word: 'athletic', meaning: '运动的；健壮的', phonetic: '/æθˈletɪk/', level: 'gaokao', example: 'He has an athletic build.', example_cn: '他有运动型的体格。' },
  { word: 'awareness', meaning: '意识；认识', phonetic: '/əˈweərnəs/', level: 'gaokao', example: 'Environmental awareness is growing worldwide.', example_cn: '环保意识在全球范围内增长。' },
  { word: 'bacteria', meaning: '细菌', phonetic: '/bækˈtɪəriə/', level: 'gaokao', example: 'Wash your hands to remove bacteria.', example_cn: '洗手以去除细菌。' },
  { word: 'bargain', meaning: '便宜货；讨价还价', phonetic: '/ˈbɑːrɡən/', level: 'gaokao', example: 'I got this jacket at a bargain price.', example_cn: '我以便宜的价格买到了这件夹克。' },
  { word: 'biography', meaning: '传记', phonetic: '/baɪˈɒɡrəfi/', level: 'gaokao', example: 'She is reading a biography of Einstein.', example_cn: '她在读爱因斯坦的传记。' },
  { word: 'boundary', meaning: '边界；界限', phonetic: '/ˈbaʊndri/', level: 'gaokao', example: 'The river forms the boundary between the two countries.', example_cn: '这条河形成了两国的边界。' },
  { word: 'campaign', meaning: '运动；战役', phonetic: '/kæmˈpeɪn/', level: 'gaokao', example: 'They launched a campaign to protect the environment.', example_cn: '他们发起了一场保护环境的运动。' },
  { word: 'candidate', meaning: '候选人；应试者', phonetic: '/ˈkændɪdət/', level: 'gaokao', example: 'She is the ideal candidate for this job.', example_cn: '她是这份工作的理想人选。' },
  { word: 'celebrity', meaning: '名人；名流', phonetic: '/səˈlebrəti/', level: 'gaokao', example: 'The celebrity was surrounded by fans.', example_cn: '这位名人被粉丝包围。' },
  { word: 'ceremony', meaning: '典礼；仪式', phonetic: '/ˈserəməni/', level: 'gaokao', example: 'The graduation ceremony was very moving.', example_cn: '毕业典礼非常感人。' },
  { word: 'characteristic', meaning: '特征；特点', phonetic: '/ˌkærəktəˈrɪstɪk/', level: 'gaokao', example: 'Patience is a characteristic of a good teacher.', example_cn: '耐心是好老师的特点。' },
  { word: 'circumstance', meaning: '环境；情况', phonetic: '/ˈsɜːrkəmstæns/', level: 'gaokao', example: 'Under no circumstances should you give up.', example_cn: '在任何情况下都不要放弃。' },
  { word: 'civilization', meaning: '文明；文化', phonetic: '/ˌsɪvəlaɪˈzeɪʃn/', level: 'gaokao', example: 'Ancient civilizations left many mysteries.', example_cn: '古代文明留下了许多谜团。' },
  { word: 'colleague', meaning: '同事；同僚', phonetic: '/ˈkɒliːɡ/', level: 'gaokao', example: 'I discussed the project with my colleagues.', example_cn: '我和同事讨论了项目。' },
  { word: 'commercial', meaning: '商业的；广告', phonetic: '/kəˈmɜːrʃl/', level: 'gaokao', example: 'The commercial was very creative.', example_cn: '这个广告非常有创意。' },
  { word: 'commitment', meaning: '承诺；投入', phonetic: '/kəˈmɪtmənt/', level: 'gaokao', example: 'Learning English requires time and commitment.', example_cn: '学习英语需要时间和投入。' },
  { word: 'companion', meaning: '同伴；伙伴', phonetic: '/kəmˈpæniən/', level: 'gaokao', example: 'My dog has been my faithful companion.', example_cn: '我的狗是我忠实的伙伴。' },
  { word: 'comprehensive', meaning: '全面的；综合的', phonetic: '/ˌkɒmprɪˈhensɪv/', level: 'gaokao', example: 'We need a comprehensive review of the system.', example_cn: '我们需要对系统进行全面审查。' },
  { word: 'concentrate', meaning: '集中；专注', phonetic: '/ˈkɒnsntreɪt/', level: 'gaokao', example: 'I need to concentrate on my studies.', example_cn: '我需要专注于学习。' },
  { word: 'consequence', meaning: '结果；后果', phonetic: '/ˈkɒnsɪkwəns/', level: 'gaokao', example: 'Every action has its consequences.', example_cn: '每个行动都有其后果。' },
  { word: 'conservation', meaning: '保护；保存', phonetic: '/ˌkɒnsərˈveɪʃn/', level: 'gaokao', example: 'Wildlife conservation is everyone responsibility.', example_cn: '野生动物保护是每个人的责任。' },
  { word: 'contemporary', meaning: '当代的；同时代的', phonetic: '/kənˈtemprəri/', level: 'gaokao', example: 'She enjoys contemporary art.', example_cn: '她喜欢当代艺术。' },
  { word: 'contribute', meaning: '贡献；捐献', phonetic: '/kənˈtrɪbjuːt/', level: 'gaokao', example: 'Everyone should contribute to the team.', example_cn: '每个人都应为团队做出贡献。' },
  { word: 'convenient', meaning: '方便的；便利的', phonetic: '/kənˈviːniənt/', level: 'gaokao', example: 'Online shopping is very convenient.', example_cn: '网上购物非常方便。' },
  { word: 'conversation', meaning: '对话；交谈', phonetic: '/ˌkɒnvərˈseɪʃn/', level: 'gaokao', example: 'We had a long conversation about life.', example_cn: '我们进行了一次关于人生的长谈。' },
  { word: 'cooperation', meaning: '合作；协作', phonetic: '/kəʊˌɒpəˈreɪʃn/', level: 'gaokao', example: 'International cooperation is needed to solve this issue.', example_cn: '需要国际合作来解决这个问题。' },
]
