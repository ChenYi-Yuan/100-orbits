import { classification, type Course } from './curriculum.ts';

// Product planning suggestions for the curated demo sets. Legacy category stays intact.
const suggestions = {
  cs: {
    foundation: ['計算機概論','微積分（一）','微積分（二）','計算機程式設計','計算機程式設計實習','數位邏輯設計','線性代數','離散數學','機率與統計'],
    exploration: ['互動式網頁程式設計','電腦圖學概論','生成式人工智慧'],
  },
  design: {
    foundation: ['人文與藝術','互動設計概論','基礎素描繪畫','數位繪圖技法','跨域互動設計思考','使用者設計基礎','互動媒體腳本企劃','符號學與圖像設計'],
    exploration: ['程式設計與人工智慧導論','電子介面設計','工程藝術表現實務','品牌設計微學分','機電介面整合實務','AI生成設計與IP應用實務','產品創新設計與創業','AI人工智慧科技應用','人機科技創作','設計與創新科技跨域專題'],
  },
  scm: {
    foundation: ['管理學','經濟學','會計學','微積分','供應鏈概論','統計學','管理軟體概論'],
    exploration: ['程式設計','資料庫應用','大數據分析','系統分析','物聯網應用','供應鏈金融','產業智慧化'],
  },
  mech: {
    foundation: ['物理（一）','物理（二）','微積分（一）','微積分（二）','化學','計算機程式與實習','靜力學','工程數學（一）','工程數學（二）','工程材料'],
    exploration: ['應用電子學','邏輯設計','光電工程','光電檢測與實習','工業4.0概論','電動車科技'],
  },
};

export function suggestDemoTracks(key: keyof typeof suggestions, courses: Course[]): Course[] {
  const { foundation, exploration } = suggestions[key];
  return courses.map(course => ({
    ...course,
    learningTrack: foundation.includes(course.title) ? 'foundation' : exploration.includes(course.title) ? 'exploration' : 'specialization',
    requirement: classification(course).requirement,
  }));
}
