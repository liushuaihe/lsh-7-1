import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  User,
  Skill,
  Task,
  Order,
  Review,
  Transaction,
  OrderType,
  OrderStatus,
  TransactionType,
  SafeUser,
} from '../shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

interface DatabaseData {
  users: User[];
  skills: Skill[];
  tasks: Task[];
  orders: Order[];
  reviews: Review[];
  transactions: Transaction[];
  nextIds: {
    users: number;
    skills: number;
    tasks: number;
    orders: number;
    reviews: number;
    transactions: number;
  };
}

const emptyData: DatabaseData = {
  users: [],
  skills: [],
  tasks: [],
  orders: [],
  reviews: [],
  transactions: [],
  nextIds: {
    users: 1,
    skills: 1,
    tasks: 1,
    orders: 1,
    reviews: 1,
    transactions: 1,
  },
};

function omitPassword(user: User): SafeUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

export class Database {
  private users: Map<number, User>;
  private skills: Map<number, Skill>;
  private tasks: Map<number, Task>;
  private orders: Map<number, Order>;
  private reviews: Map<number, Review>;
  private transactions: Map<number, Transaction>;
  private sessions: Map<string, number>;
  private nextIds: DatabaseData['nextIds'];

  constructor() {
    this.users = new Map();
    this.skills = new Map();
    this.tasks = new Map();
    this.orders = new Map();
    this.reviews = new Map();
    this.transactions = new Map();
    this.sessions = new Map();
    this.nextIds = { ...emptyData.nextIds };
  }

  private ensureDataDir(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  load(): void {
    this.ensureDataDir();
    if (!fs.existsSync(DATA_FILE)) {
      this.createMockData();
      this.save();
      return;
    }
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const data: DatabaseData = JSON.parse(raw);
      this.users = new Map(data.users.map((u) => [u.id, u]));
      this.skills = new Map(data.skills.map((s) => [s.id, s]));
      this.tasks = new Map(data.tasks.map((t) => [t.id, t]));
      this.orders = new Map(data.orders.map((o) => [o.id, o]));
      this.reviews = new Map(data.reviews.map((r) => [r.id, r]));
      this.transactions = new Map(data.transactions.map((t) => [t.id, t]));
      this.nextIds = data.nextIds;
    } catch {
      this.createMockData();
      this.save();
    }
  }

  save(): void {
    this.ensureDataDir();
    const data: DatabaseData = {
      users: Array.from(this.users.values()),
      skills: Array.from(this.skills.values()),
      tasks: Array.from(this.tasks.values()),
      orders: Array.from(this.orders.values()),
      reviews: Array.from(this.reviews.values()),
      transactions: Array.from(this.transactions.values()),
      nextIds: { ...this.nextIds },
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  createMockData(): void {
    this.users.clear();
    this.skills.clear();
    this.tasks.clear();
    this.orders.clear();
    this.reviews.clear();
    this.transactions.clear();
    this.nextIds = { ...emptyData.nextIds };

    const now = new Date().toISOString();

    const mockUsers: Omit<User, 'id'>[] = [
      {
        username: '张伟',
        email: 'zhangwei@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhangwei',
        bio: '资深前端工程师，擅长 React 和 Vue 开发，爱好摄影和徒步。',
        location: '北京市东城区',
        latitude: 39.9042,
        longitude: 116.4074,
        tags: ['专业可靠', '认真负责', '沟通顺畅'],
        skills: ['JavaScript', 'React', 'TypeScript', '摄影'],
        isVerified: true,
        reputationScore: 92,
        timeBalance: 128,
        completedOrders: 35,
        rating: 4.8,
        createdAt: now,
      },
      {
        username: '李娜',
        email: 'lina@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=lina',
        bio: '英语专业八级，雅思 8.5，有 5 年英语教学经验。',
        location: '上海市浦东新区',
        latitude: 31.2304,
        longitude: 121.4737,
        tags: ['耐心细致', '专业可靠', '准时守信'],
        skills: ['英语', '雅思辅导', '翻译', '写作'],
        isVerified: true,
        reputationScore: 95,
        timeBalance: 256,
        completedOrders: 68,
        rating: 4.9,
        createdAt: now,
      },
      {
        username: '王强',
        email: 'wangqiang@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=wangqiang',
        bio: '健身教练，国家二级运动员，擅长力量训练和营养指导。',
        location: '广东省深圳市南山区',
        latitude: 22.5431,
        longitude: 114.0579,
        tags: ['高效快捷', '认真负责'],
        skills: ['健身', '力量训练', '营养指导', '瑜伽'],
        isVerified: false,
        reputationScore: 88,
        timeBalance: 89,
        completedOrders: 42,
        rating: 4.7,
        createdAt: now,
      },
      {
        username: '刘芳',
        email: 'liufang@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=liufang',
        bio: '美术老师，擅长素描、水彩、油画，儿童绘画教育经验丰富。',
        location: '四川省成都市武侯区',
        latitude: 30.5728,
        longitude: 104.0668,
        tags: ['耐心细致', '创意十足'],
        skills: ['素描', '水彩', '油画', '儿童绘画'],
        isVerified: true,
        reputationScore: 90,
        timeBalance: 156,
        completedOrders: 51,
        rating: 4.8,
        createdAt: now,
      },
      {
        username: '陈明',
        email: 'chenming@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=chenming',
        bio: '全职吉他手，有 10 年演奏经验，擅长民谣和指弹吉他教学。',
        location: '陕西省西安市雁塔区',
        latitude: 34.3416,
        longitude: 108.9398,
        tags: ['乐于助人', '沟通顺畅'],
        skills: ['吉他', '民谣', '指弹吉他', '乐理'],
        isVerified: false,
        reputationScore: 86,
        timeBalance: 72,
        completedOrders: 28,
        rating: 4.6,
        createdAt: now,
      },
      {
        username: '赵雪',
        email: 'zhaoxue@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhaoxue',
        bio: '心理咨询师，国家二级心理咨询师，擅长情绪管理和人际关系咨询。',
        location: '山东省青岛市市南区',
        latitude: 36.0671,
        longitude: 120.3826,
        tags: ['耐心细致', '专业可靠', '乐于助人'],
        skills: ['心理咨询', '情绪管理', '人际关系', '职业规划'],
        isVerified: true,
        reputationScore: 94,
        timeBalance: 198,
        completedOrders: 76,
        rating: 4.9,
        createdAt: now,
      },
      {
        username: '孙磊',
        email: 'sunlei@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sunlei',
        bio: '资深厨师，曾在五星级酒店工作，擅长川菜和粤菜制作。',
        location: '广东省广州市天河区',
        latitude: 23.1291,
        longitude: 113.2644,
        tags: ['专业可靠', '创意十足'],
        skills: ['烹饪', '川菜', '粤菜', '烘焙'],
        isVerified: true,
        reputationScore: 89,
        timeBalance: 112,
        completedOrders: 39,
        rating: 4.7,
        createdAt: now,
      },
      {
        username: '周婷',
        email: 'zhouting@example.com',
        passwordHash: 'hash123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=zhouting',
        bio: '资深 UI/UX 设计师，专注于移动端和 Web 界面设计。',
        location: '浙江省杭州市西湖区',
        latitude: 30.2741,
        longitude: 120.1551,
        tags: ['创意十足', '高效快捷', '专业可靠'],
        skills: ['UI设计', 'UX设计', 'Figma', 'Photoshop'],
        isVerified: true,
        reputationScore: 91,
        timeBalance: 167,
        completedOrders: 58,
        rating: 4.8,
        createdAt: now,
      },
    ];

    const users: User[] = mockUsers.map((u) => ({
      ...u,
      id: this.nextIds.users++,
    }));
    users.forEach((u) => this.users.set(u.id, u));

    const mockSkillsData = [
      { title: 'React 前端开发', description: '从基础到高级的 React 开发教学，包括 Hooks、状态管理、路由等核心概念。', category: '编程开发', tags: ['React', 'JavaScript', '前端'], hourlyRate: 8, serviceMode: 'online' as const, availableTime: '工作日 19:00-22:00', providerIndex: 0 },
      { title: '雅思口语一对一', description: '针对雅思口语考试的针对性训练，提供真实场景模拟和评分反馈。', category: '语言学习', tags: ['英语', '雅思', '口语'], hourlyRate: 10, serviceMode: 'both' as const, availableTime: '全天可约', providerIndex: 1 },
      { title: '私人健身定制计划', description: '根据个人体质和目标，定制专属健身计划和饮食方案。', category: '运动健身', tags: ['健身', '减脂', '增肌'], hourlyRate: 6, serviceMode: 'offline' as const, availableTime: '周一至周五 09:00-21:00', providerIndex: 2 },
      { title: '水彩画入门课程', description: '零基础水彩画教学，从材料选择到作品创作的完整学习路径。', category: '艺术创作', tags: ['水彩', '绘画', '艺术'], hourlyRate: 5, serviceMode: 'both' as const, availableTime: '周末全天', providerIndex: 3 },
      { title: '吉他弹唱速成班', description: '30 天学会吉他弹唱，掌握基础和弦和常用扫弦节奏。', category: '音乐教学', tags: ['吉他', '弹唱', '民谣'], hourlyRate: 5, serviceMode: 'online' as const, availableTime: '周二、周四 20:00-22:00', providerIndex: 4 },
      { title: '职场情绪管理咨询', description: '帮助应对职场压力和焦虑，建立健康的心理应对机制。', category: '心理咨询', tags: ['心理咨询', '职场', '情绪管理'], hourlyRate: 12, serviceMode: 'online' as const, availableTime: '需提前预约', providerIndex: 5 },
      { title: '正宗川菜教学', description: '手把手教你制作经典川菜，回锅肉、麻婆豆腐、水煮鱼等。', category: '美食烹饪', tags: ['烹饪', '川菜', '家常菜'], hourlyRate: 7, serviceMode: 'offline' as const, availableTime: '周六 14:00-18:00', providerIndex: 6 },
      { title: '移动端 UI 设计实战', description: '从 0 到 1 完成 App 界面设计，掌握 Figma 和设计规范。', category: '设计创意', tags: ['UI设计', 'Figma', '移动端'], hourlyRate: 9, serviceMode: 'online' as const, availableTime: '工作日晚上', providerIndex: 7 },
      { title: 'TypeScript 进阶', description: '深入学习 TypeScript 高级类型、泛型、装饰器等特性。', category: '编程开发', tags: ['TypeScript', 'JavaScript', '类型系统'], hourlyRate: 9, serviceMode: 'online' as const, availableTime: '周一、周三 20:00-22:00', providerIndex: 0 },
      { title: '商务英语写作', description: '提升商务邮件、报告、提案的英文写作能力和专业表达。', category: '语言学习', tags: ['英语', '商务', '写作'], hourlyRate: 8, serviceMode: 'online' as const, availableTime: '工作日白天', providerIndex: 1 },
      { title: '瑜伽基础课', description: '适合初学者的瑜伽练习，改善体态，舒缓身心。', category: '运动健身', tags: ['瑜伽', '塑形', '放松'], hourlyRate: 4, serviceMode: 'both' as const, availableTime: '每日 07:00-09:00', providerIndex: 2 },
      { title: '素描基础训练', description: '系统学习素描基础技法，光影、透视、结构全掌握。', category: '艺术创作', tags: ['素描', '绘画', '基础'], hourlyRate: 5, serviceMode: 'offline' as const, availableTime: '周日全天', providerIndex: 3 },
    ];

    const skills: Skill[] = mockSkillsData.map((s) => {
      const skill: Skill = {
        id: this.nextIds.skills++,
        title: s.title,
        description: s.description,
        category: s.category,
        tags: s.tags,
        hourlyRate: s.hourlyRate,
        serviceMode: s.serviceMode,
        availableTime: s.availableTime,
        providerId: users[s.providerIndex].id,
        rating: 4 + Math.random(),
        reviewCount: Math.floor(Math.random() * 30) + 5,
        createdAt: now,
      };
      return skill;
    });
    skills.forEach((s) => this.skills.set(s.id, s));

    skills.forEach((skill) => {
      const provider = this.users.get(skill.providerId);
      if (provider) {
        skill.provider = omitPassword(provider);
      }
    });

    const mockTasksData = [
      { title: '开发个人博客网站', description: '需要使用 React + TypeScript 开发一个个人博客网站，包含文章列表、详情页、搜索功能。', category: '编程开发', tags: ['React', 'TypeScript', '博客'], budget: 40, deadline: '2025-08-01', urgency: 'medium' as const, requesterIndex: 1 },
      { title: '翻译英文技术文档', description: '有一份约 5000 字的英文技术文档需要翻译成中文，要求专业准确。', category: '语言学习', tags: ['翻译', '英语', '技术文档'], budget: 50, deadline: '2025-07-25', urgency: 'high' as const, requesterIndex: 0 },
      { title: '定制健身减脂计划', description: '身高 175cm，体重 85kg，希望在 3 个月内减脂 10kg，需要专业的健身和饮食计划。', category: '运动健身', tags: ['健身', '减脂', '营养'], budget: 24, deadline: '2025-07-30', urgency: 'low' as const, requesterIndex: 4 },
      { title: '设计公司 Logo', description: '初创公司需要一个简洁现代的 Logo，用于网站和名片。', category: '设计创意', tags: ['Logo设计', '品牌设计', 'Figma'], budget: 36, deadline: '2025-07-28', urgency: 'medium' as const, requesterIndex: 6 },
      { title: '学吉他弹唱 10 首歌', description: '零基础，想学会用吉他弹唱 10 首流行歌曲。', category: '音乐教学', tags: ['吉他', '弹唱', '流行'], budget: 60, deadline: '2025-09-01', urgency: 'low' as const, requesterIndex: 7 },
      { title: '儿童绘画启蒙教育', description: '孩子 6 岁，希望培养绘画兴趣，需要有耐心的老师进行启蒙教学。', category: '艺术创作', tags: ['儿童绘画', '启蒙', '兴趣培养'], budget: 32, deadline: '2025-08-15', urgency: 'medium' as const, requesterIndex: 2 },
      { title: '职场人际关系咨询', description: '最近在工作中遇到一些人际冲突，希望获得专业的咨询建议。', category: '心理咨询', tags: ['心理咨询', '职场', '人际关系'], budget: 36, deadline: '2025-07-22', urgency: 'high' as const, requesterIndex: 3 },
      { title: '学习烘焙基础', description: '想学习烘焙入门，能做饼干、蛋糕、面包等基础点心。', category: '美食烹饪', tags: ['烘焙', '甜点', '入门'], budget: 28, deadline: '2025-08-10', urgency: 'low' as const, requesterIndex: 5 },
    ];

    const tasks: Task[] = mockTasksData.map((t) => {
      const task: Task = {
        id: this.nextIds.tasks++,
        title: t.title,
        description: t.description,
        category: t.category,
        tags: t.tags,
        budget: t.budget,
        deadline: t.deadline,
        urgency: t.urgency,
        requesterId: users[t.requesterIndex].id,
        status: Math.random() > 0.5 ? 'open' : 'in_progress',
        createdAt: now,
      };
      return task;
    });
    tasks.forEach((t) => this.tasks.set(t.id, t));

    tasks.forEach((task) => {
      const requester = this.users.get(task.requesterId);
      if (requester) {
        task.requester = omitPassword(requester);
      }
    });

    const orderTypes: OrderType[] = ['skill_purchase', 'task_accept'];
    const orderStatuses: OrderStatus[] = ['pending', 'in_progress', 'completed_pending', 'completed', 'cancelled'];

    const mockOrders: Omit<Order, 'id'>[] = [
      {
        type: 'skill_purchase',
        skillId: skills[0].id,
        requesterId: users[1].id,
        providerId: users[0].id,
        totalAmount: 16,
        amount: 16,
        status: 'completed',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
          { status: 'completed_pending', timestamp: now },
          { status: 'completed', timestamp: now },
        ],
        note: '约定每周二、周四上课',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'task_accept',
        taskId: tasks[0].id,
        requesterId: tasks[0].requesterId,
        providerId: users[0].id,
        totalAmount: tasks[0].budget,
        amount: tasks[0].budget,
        status: 'in_progress',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
        ],
        note: '两周内完成',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'skill_purchase',
        skillId: skills[1].id,
        requesterId: users[2].id,
        providerId: users[1].id,
        totalAmount: 30,
        amount: 30,
        status: 'completed',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
          { status: 'completed_pending', timestamp: now },
          { status: 'completed', timestamp: now },
        ],
        note: '雅思口语一对一 3 节课',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'skill_purchase',
        skillId: skills[2].id,
        requesterId: users[3].id,
        providerId: users[2].id,
        totalAmount: 12,
        amount: 12,
        status: 'pending',
        statusHistory: [
          { status: 'pending', timestamp: now },
        ],
        note: '想先咨询一下',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'task_accept',
        taskId: tasks[2].id,
        requesterId: tasks[2].requesterId,
        providerId: users[2].id,
        totalAmount: tasks[2].budget,
        amount: tasks[2].budget,
        status: 'completed_pending',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
          { status: 'completed_pending', timestamp: now },
        ],
        note: '计划已完成，等待确认',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'skill_purchase',
        skillId: skills[7].id,
        requesterId: users[0].id,
        providerId: users[7].id,
        totalAmount: 27,
        amount: 27,
        status: 'in_progress',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
        ],
        note: 'UI 设计项目合作',
        createdAt: now,
        updatedAt: now,
      },
      {
        type: 'skill_purchase',
        skillId: skills[5].id,
        requesterId: users[4].id,
        providerId: users[5].id,
        totalAmount: 24,
        amount: 24,
        status: 'completed',
        statusHistory: [
          { status: 'pending', timestamp: now },
          { status: 'in_progress', timestamp: now },
          { status: 'completed_pending', timestamp: now },
          { status: 'completed', timestamp: now },
        ],
        note: '两次咨询',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const orders: Order[] = mockOrders.map((o) => ({
      ...o,
      id: this.nextIds.orders++,
    }));
    orders.forEach((o) => this.orders.set(o.id, o));

    orders.forEach((order) => {
      if (order.skillId) {
        const skill = this.skills.get(order.skillId);
        if (skill) order.skill = skill;
      }
      if (order.taskId) {
        const task = this.tasks.get(order.taskId);
        if (task) order.task = task;
      }
    });

    const mockReviews: Omit<Review, 'id'>[] = [
      {
        orderId: orders[0].id,
        reviewerId: orders[0].requesterId,
        revieweeId: orders[0].providerId,
        rating: 5,
        comment: '老师讲解非常清晰，知识点覆盖全面，收获很大！',
        content: '老师讲解非常清晰，知识点覆盖全面，收获很大！',
        tags: ['讲解清晰', '专业', '准时'],
        createdAt: now,
      },
      {
        orderId: orders[2].id,
        reviewerId: orders[2].requesterId,
        revieweeId: orders[2].providerId,
        rating: 5,
        comment: '李老师非常专业，口语进步很明显，强烈推荐！',
        content: '李老师非常专业，口语进步很明显，强烈推荐！',
        tags: ['专业', '耐心', '效果好'],
        createdAt: now,
      },
      {
        orderId: orders[6].id,
        reviewerId: orders[6].requesterId,
        revieweeId: orders[6].providerId,
        rating: 4,
        comment: '咨询很有帮助，学会了很多调节情绪的方法。',
        content: '咨询很有帮助，学会了很多调节情绪的方法。',
        tags: ['有耐心', '有帮助'],
        createdAt: now,
      },
    ];

    mockReviews.forEach((r) => {
      const review: Review = {
        ...r,
        id: this.nextIds.reviews++,
      };
      this.reviews.set(review.id, review);
    });

    Array.from(this.reviews.values()).forEach((review) => {
      const reviewer = this.users.get(review.reviewerId);
      if (reviewer) review.reviewer = omitPassword(reviewer);
      const reviewee = this.users.get(review.revieweeId);
      if (reviewee) review.reviewee = omitPassword(reviewee);
    });

    const mockTransactions: Omit<Transaction, 'id'>[] = [
      { userId: users[0].id, type: 'income', amount: 16, balanceAfter: 128, description: '订单完成收入', orderId: orders[0].id, createdAt: now },
      { userId: users[1].id, type: 'expense', amount: 16, balanceAfter: 240, description: '购买服务支出', orderId: orders[0].id, createdAt: now },
      { userId: users[1].id, type: 'income', amount: 30, balanceAfter: 256, description: '订单完成收入', orderId: orders[2].id, createdAt: now },
      { userId: users[2].id, type: 'expense', amount: 30, balanceAfter: 89, description: '购买服务支出', orderId: orders[2].id, createdAt: now },
      { userId: users[5].id, type: 'income', amount: 24, balanceAfter: 198, description: '订单完成收入', orderId: orders[6].id, createdAt: now },
      { userId: users[4].id, type: 'expense', amount: 24, balanceAfter: 72, description: '购买服务支出', orderId: orders[6].id, createdAt: now },
      { userId: users[3].id, type: 'frozen', amount: 12, balanceAfter: 144, description: '订单冻结金额', orderId: orders[3].id, createdAt: now },
    ];

    mockTransactions.forEach((t) => {
      const transaction: Transaction = {
        ...t,
        id: this.nextIds.transactions++,
      };
      this.transactions.set(transaction.id, transaction);
    });
  }

  getAllUsers(): SafeUser[] {
    return Array.from(this.users.values()).map(omitPassword);
  }

  getUserById(id: number): User | undefined {
    return this.users.get(id);
  }

  getSafeUserById(id: number): SafeUser | undefined {
    const user = this.users.get(id);
    return user ? omitPassword(user) : undefined;
  }

  createUser(data: Omit<User, 'id' | 'createdAt' | 'reputationScore' | 'timeBalance' | 'completedOrders' | 'rating' | 'tags' | 'isVerified' | 'skills' | 'latitude' | 'longitude'> & Partial<Pick<User, 'reputationScore' | 'timeBalance' | 'completedOrders' | 'rating' | 'tags' | 'isVerified' | 'skills' | 'latitude' | 'longitude'>>): User {
    const now = new Date().toISOString();
    const user: User = {
      reputationScore: 80,
      timeBalance: 20,
      completedOrders: 0,
      rating: 0,
      tags: [],
      isVerified: false,
      skills: [],
      latitude: 0,
      longitude: 0,
      ...data,
      id: this.nextIds.users++,
      createdAt: now,
    };
    this.users.set(user.id, user);
    this.save();
    return user;
  }

  updateUser(id: number, data: Partial<User>): User | undefined {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...data };
    this.users.set(id, updated);
    this.save();
    return updated;
  }

  deleteUser(id: number): boolean {
    const result = this.users.delete(id);
    if (result) this.save();
    return result;
  }

  getUserByEmail(email: string): User | undefined {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  getUserByUsername(username: string): User | undefined {
    return Array.from(this.users.values()).find((u) => u.username === username);
  }

  createSession(userId: number): string {
    const token = randomUUID();
    this.sessions.set(token, userId);
    return token;
  }

  deleteSession(token: string): void {
    this.sessions.delete(token);
  }

  getUserIdBySession(token: string): number | undefined {
    return this.sessions.get(token);
  }

  getAllSkills(): Skill[] {
    return Array.from(this.skills.values()).map((s) => {
      if (!s.provider) {
        const provider = this.users.get(s.providerId);
        if (provider) s.provider = omitPassword(provider);
      }
      return s;
    });
  }

  getSkillById(id: number): Skill | undefined {
    const skill = this.skills.get(id);
    if (skill && !skill.provider) {
      const provider = this.users.get(skill.providerId);
      if (provider) skill.provider = omitPassword(provider);
    }
    return skill;
  }

  createSkill(data: Omit<Skill, 'id' | 'createdAt' | 'rating' | 'reviewCount'> & Partial<Pick<Skill, 'rating' | 'reviewCount'>>): Skill {
    const now = new Date().toISOString();
    const skill: Skill = {
      rating: 0,
      reviewCount: 0,
      ...data,
      id: this.nextIds.skills++,
      createdAt: now,
    };
    const provider = this.users.get(skill.providerId);
    if (provider) skill.provider = omitPassword(provider);
    this.skills.set(skill.id, skill);
    this.save();
    return skill;
  }

  updateSkill(id: number, data: Partial<Skill>): Skill | undefined {
    const skill = this.skills.get(id);
    if (!skill) return undefined;
    const updated = { ...skill, ...data };
    this.skills.set(id, updated);
    this.save();
    return updated;
  }

  deleteSkill(id: number): boolean {
    const result = this.skills.delete(id);
    if (result) this.save();
    return result;
  }

  listSkills(options: {
    category?: string;
    minRate?: number;
    maxRate?: number;
    search?: string;
    providerId?: number;
    page?: number;
    pageSize?: number;
  }): { list: Skill[]; total: number } {
    let items = this.getAllSkills();

    if (options.category) {
      items = items.filter((s) => s.category === options.category);
    }
    if (options.minRate !== undefined) {
      items = items.filter((s) => s.hourlyRate >= options.minRate!);
    }
    if (options.maxRate !== undefined) {
      items = items.filter((s) => s.hourlyRate <= options.maxRate!);
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      items = items.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (options.providerId !== undefined) {
      items = items.filter((s) => s.providerId === options.providerId);
    }

    const total = items.length;
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const list = items.slice(start, start + pageSize);

    return { list, total };
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values()).map((t) => {
      if (!t.requester) {
        const requester = this.users.get(t.requesterId);
        if (requester) t.requester = omitPassword(requester);
      }
      return t;
    });
  }

  getTaskById(id: number): Task | undefined {
    const task = this.tasks.get(id);
    if (task && !task.requester) {
      const requester = this.users.get(task.requesterId);
      if (requester) task.requester = omitPassword(requester);
    }
    return task;
  }

  createTask(data: Omit<Task, 'id' | 'createdAt' | 'status'> & Partial<Pick<Task, 'status'>>): Task {
    const now = new Date().toISOString();
    const task: Task = {
      status: 'open',
      ...data,
      id: this.nextIds.tasks++,
      createdAt: now,
    };
    const requester = this.users.get(task.requesterId);
    if (requester) task.requester = omitPassword(requester);
    this.tasks.set(task.id, task);
    this.save();
    return task;
  }

  updateTask(id: number, data: Partial<Task>): Task | undefined {
    const task = this.tasks.get(id);
    if (!task) return undefined;
    const updated = { ...task, ...data };
    this.tasks.set(id, updated);
    this.save();
    return updated;
  }

  deleteTask(id: number): boolean {
    const result = this.tasks.delete(id);
    if (result) this.save();
    return result;
  }

  listTasks(options: {
    category?: string;
    minBudget?: number;
    maxBudget?: number;
    urgency?: string;
    status?: string;
    search?: string;
    requesterId?: number;
    page?: number;
    pageSize?: number;
  }): { list: Task[]; total: number } {
    let items = this.getAllTasks();

    if (options.category) {
      items = items.filter((t) => t.category === options.category);
    }
    if (options.minBudget !== undefined) {
      items = items.filter((t) => t.budget >= options.minBudget!);
    }
    if (options.maxBudget !== undefined) {
      items = items.filter((t) => t.budget <= options.maxBudget!);
    }
    if (options.urgency) {
      items = items.filter((t) => t.urgency === options.urgency);
    }
    if (options.status) {
      items = items.filter((t) => t.status === options.status);
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      items = items.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    if (options.requesterId !== undefined) {
      items = items.filter((t) => t.requesterId === options.requesterId);
    }

    const total = items.length;
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const list = items.slice(start, start + pageSize);

    return { list, total };
  }

  private enrichOrder(order: Order): Order {
    if (!order.skill && order.skillId) {
      const skill = this.skills.get(order.skillId);
      if (skill) order.skill = skill;
    }
    if (!order.task && order.taskId) {
      const task = this.tasks.get(order.taskId);
      if (task) order.task = task;
    }
    return order;
  }

  getAllOrders(): Order[] {
    return Array.from(this.orders.values()).map((o) => this.enrichOrder(o));
  }

  getOrderById(id: number): Order | undefined {
    const order = this.orders.get(id);
    return order ? this.enrichOrder(order) : undefined;
  }

  createOrder(data: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory'> & { statusHistory?: Order['statusHistory'] }): Order {
    const now = new Date().toISOString();
    const order: Order = {
      ...data,
      id: this.nextIds.orders++,
      createdAt: now,
      updatedAt: now,
      statusHistory: data.statusHistory || [{ status: data.status, timestamp: now }],
    };
    this.orders.set(order.id, order);
    this.save();
    return this.enrichOrder(order);
  }

  updateOrder(id: number, data: Partial<Order>): Order | undefined {
    const order = this.orders.get(id);
    if (!order) return undefined;
    const now = new Date().toISOString();
    const updated: Order = {
      ...order,
      ...data,
      updatedAt: now,
      statusHistory: data.status
        ? [...order.statusHistory, { status: data.status, timestamp: now }]
        : order.statusHistory,
    };
    this.orders.set(id, updated);
    this.save();
    return this.enrichOrder(updated);
  }

  deleteOrder(id: number): boolean {
    const result = this.orders.delete(id);
    if (result) this.save();
    return result;
  }

  listOrders(options: {
    userId?: number;
    status?: OrderStatus;
    type?: OrderType;
    page?: number;
    pageSize?: number;
  }): { list: Order[]; total: number } {
    let items = this.getAllOrders();

    if (options.userId !== undefined) {
      items = items.filter(
        (o) => o.requesterId === options.userId || o.providerId === options.userId
      );
    }
    if (options.status) {
      items = items.filter((o) => o.status === options.status);
    }
    if (options.type) {
      items = items.filter((o) => o.type === options.type);
    }

    const total = items.length;
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const list = items.slice(start, start + pageSize);

    return { list, total };
  }

  private enrichReview(review: Review): Review {
    if (!review.reviewer) {
      const reviewer = this.users.get(review.reviewerId);
      if (reviewer) review.reviewer = omitPassword(reviewer);
    }
    if (!review.reviewee) {
      const reviewee = this.users.get(review.revieweeId);
      if (reviewee) review.reviewee = omitPassword(reviewee);
    }
    return review;
  }

  getAllReviews(): Review[] {
    return Array.from(this.reviews.values()).map((r) => this.enrichReview(r));
  }

  getReviewById(id: number): Review | undefined {
    const review = this.reviews.get(id);
    return review ? this.enrichReview(review) : undefined;
  }

  createReview(data: Omit<Review, 'id' | 'createdAt'>): Review {
    const now = new Date().toISOString();
    const review: Review = {
      ...data,
      id: this.nextIds.reviews++,
      createdAt: now,
    };
    this.reviews.set(review.id, review);
    this.save();
    return this.enrichReview(review);
  }

  updateReview(id: number, data: Partial<Review>): Review | undefined {
    const review = this.reviews.get(id);
    if (!review) return undefined;
    const updated = { ...review, ...data };
    this.reviews.set(id, updated);
    this.save();
    return this.enrichReview(updated);
  }

  deleteReview(id: number): boolean {
    const result = this.reviews.delete(id);
    if (result) this.save();
    return result;
  }

  listReviews(options: { orderId?: number; revieweeId?: number; reviewerId?: number }): Review[] {
    let items = this.getAllReviews();

    if (options.orderId !== undefined) {
      items = items.filter((r) => r.orderId === options.orderId);
    }
    if (options.revieweeId !== undefined) {
      items = items.filter((r) => r.revieweeId === options.revieweeId);
    }
    if (options.reviewerId !== undefined) {
      items = items.filter((r) => r.reviewerId === options.reviewerId);
    }

    return items;
  }

  getAllTransactions(): Transaction[] {
    return Array.from(this.transactions.values());
  }

  getTransactionById(id: number): Transaction | undefined {
    return this.transactions.get(id);
  }

  createTransaction(data: Omit<Transaction, 'id' | 'createdAt'>): Transaction {
    const now = new Date().toISOString();
    const transaction: Transaction = {
      ...data,
      id: this.nextIds.transactions++,
      createdAt: now,
    };
    this.transactions.set(transaction.id, transaction);
    this.save();
    return transaction;
  }

  getTransactionsByUserId(userId: number): Transaction[] {
    return Array.from(this.transactions.values()).filter((t) => t.userId === userId);
  }

  getFrozenBalance(userId: number): number {
    const pendingOrders = this.listOrders({ userId, status: 'pending' }).list
      .concat(this.listOrders({ userId, status: 'in_progress' }).list)
      .concat(this.listOrders({ userId, status: 'completed_pending' }).list);
    return pendingOrders
      .filter((o) => o.requesterId === userId)
      .reduce((sum, o) => sum + o.totalAmount, 0);
  }
}

export const db = new Database();

export function hashPassword(password: string): string {
  return btoa(password);
}

export function comparePassword(password: string, hash: string): boolean {
  return btoa(password) === hash;
}
