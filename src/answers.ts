/** What the agents can say. Every answer comes from Adarsh's resume; nothing is generated. */
export interface Answer { agent: string; stop: string; keys: string; text: string }
export const answers: Answer[] = [
  { agent: 'Vision', stop: 'factory', keys: 'factory factories manufacturing defect defects detect detection inspection inspect camera cameras industrial textile yarn metal scratch dent yolo rf-detr rt-detr detr segmentation hardware rig laser arduino jetson edge computer vision quality', text: 'He built real-time defect detection for a textile manufacturer on an 11-camera rig, covering five defect classes. He also built dent and scratch detection for an auto-components maker, deployed on site and on NVIDIA Jetson.' },
  { agent: 'Retail', stop: 'retail', keys: 'retail shop store stores footfall people person count counting cctv video customer customers heatmap apparel visitors surveillance', text: 'He trained YOLO and RF-DETR person detectors on more than 2,800 images for an apparel brand. The system leaves uniformed staff out of the count and shows heatmaps on a live dashboard.' },
  { agent: 'Documents', stop: 'documents', keys: 'document documents paper paperwork ocr scan scanner scanning pages invoice invoices form forms split splitting classify classification extraction extract digitise digitize digitisation paddleocr onnx quantise quantize quantised quantized faster automate', text: 'He worked on a document capture app that splits stacks of up to 1,000 pages, classifies each document and extracts its fields. He also made its OCR about 1.5× faster on CPU, for a 0.7-point drop in word recall.' },
  { agent: 'Voice', stop: 'agents', keys: 'agent agents agentic langgraph crewai multi-agent voice speech operator hands-free reporting anomaly escalation workflow workflows orchestration mcp automation', text: 'He built multi-agent workflows with LangGraph and CrewAI for automated reporting and anomaly escalation, plus voice agents so operators can work hands-free.' },
  { agent: 'Healthcare', stop: 'wondrx', keys: 'health healthcare medical medicine medicines prescription prescriptions clinical doctor pharma wondrx nlp dosage intern internship', text: 'At WONDRx he built an NLP pipeline that turns medical prescriptions into structured data: medicines, dosages and instructions.' },
  { agent: 'Dashboards', stop: 'imarticus', keys: 'dashboard dashboards power bi powerbi sql data analysis analytics analyst visualization visualisation pandas reports statistics imarticus', text: 'At Imarticus Learning he delivered more than five interactive Power BI dashboards and cleaned datasets of over 50,000 rows in Python.' },
  { agent: 'DefectGen', stop: 'defectgen', keys: 'defectgen generative genai synthetic stable diffusion lora inpainting florence image generation generate training best project favourite favorite proud impressive', text: 'DefectGen paints realistic defects onto clean product photos to create training data. With only five real images per class, it raised YOLO segmentation mAP50 from 0.65 to 0.79.' },
  { agent: 'PDF Q&A Bot', stop: 'pdf', keys: 'pdf rag retrieval llm langchain chatbot chat question questions answer embedding embeddings semantic search streamlit', text: 'His PDF Q&A Bot lets anyone upload a PDF and ask questions in plain language. It answers in under 3 seconds on average, even on documents of 100+ pages.' },
  { agent: 'TruthLens', stop: 'truthlens', keys: 'truthlens detection deepfake deepfakes fake ai-generated generated detect transformer vit gradio authenticity', text: 'TruthLens is a fine-tuned vision transformer that spots AI-generated images and videos, with over 90% test accuracy. It is live on Hugging Face.' },
  { agent: 'AgriSahayak', stop: 'agrisahayak', keys: 'agri detection agriculture agrisahayak farm farmer farmers farming crop crops plant disease leaf msp team full-stack fullstack react typescript', text: 'AgriSahayak is a team project for Indian farmers: crop planning, MSP price tracking and plant disease detection from leaf photos.' },
  { agent: 'Skills', stop: 'skills', keys: 'skill skills stack tech technology technologies tool tools language languages python javascript java framework frameworks pytorch tensorflow database databases docker aws cloud deploy deployment know', text: 'His core stack is Python, PyTorch, YOLO, LangGraph, CrewAI, ONNX Runtime, FastAPI and Docker. Pick any module in the rack to see the full list.' },
  { agent: 'Education', stop: 'education', keys: 'education study studied degree college university iit ropar mumbai bca gpa cgpa grade marks minor graduate graduated qualification', text: 'He has a BCA from the University of Mumbai with a GPA of 9.27 out of 10, and a Minor in Artificial Intelligence from IIT Ropar.' },
  { agent: 'Achievements', stop: 'achievements', keys: 'achievement achievements hackathon hackathons certificate certificates certification certifications award awards ibm finalist won google', text: 'He has taken part in more than 10 hackathons, with multiple finalist placements, and holds certifications from IBM, AWS and Google Developer Groups.' },
  { agent: 'Outbox', stop: 'contact', keys: 'contact email mail hire hiring reach message linkedin github job available availability salary call phone number mobile whatsapp connect freelance interview', text: 'Email him at adarshp12052006@gmail.com or call +91 91754 65182. His LinkedIn, GitHub and Hugging Face links are here too.' },
  { agent: 'Router', stop: 'about', keys: 'who about adarsh himself yourself introduce introduction summary background experience work works company current hashtee where based location', text: 'Adarsh is an AI Engineer in Mumbai, currently at Hashtee Lab. He builds computer vision and agentic AI systems and installs them where clients work.' },
];
const STOP = new Set('a an the is are was were do does did can could will would has have had he his him you your i me my of to in on for with and or what which how show tell any about it this that s'.split(' '));
const WEAK = new Set(['best', 'favourite', 'favorite', 'proud', 'impressive', 'work', 'works', 'faster', 'question', 'questions']);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ').split(/\s+/).filter(Boolean);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
export function ask(q: string): Answer | null {
  const all = words(q), use = all.filter((w) => !STOP.has(w));
  let best: Answer | null = null, top = 0.45; // below this it is a guess, so say we don't know
  const rare = (hit: (k: string) => boolean) => answers.filter((x) => x.keys.split(' ').some(hit)).length;
  for (const a of answers) {
    const keys = a.keys.split(' '); let score = 0;
    for (const w of use) {
      const weak = WEAK.has(w) ? 0.3 : 1, same = (k: string) => k === w, near = (k: string) => k.length > 3 && w.length > 3 && stem(k) === stem(w);
      if (keys.some(same)) score += (3 * weak) / (weak < 1 ? 3 : rare(same)); else if (keys.some(near)) score += (2 * weak) / (weak < 1 ? 3 : rare(near));
    }
    if (score > top) { top = score; best = a; }
  }
  if (!best && all.some((w) => w === 'about' || w === 'he' || w === 'you') && all.length < 6 && /who|about/.test(q.toLowerCase())) best = answers.find((a) => a.stop === 'about')!;
  return best;
}
