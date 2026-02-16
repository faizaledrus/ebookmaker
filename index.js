import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Wand2, 
  Plus, 
  Trash2, 
  Download, 
  Image as ImageIcon, 
  Loader2, 
  ChevronRight, 
  Layout, 
  FileText, 
  Save, 
  Sparkles, 
  Hash, 
  RefreshCw, 
  ChevronUp, 
  ChevronDown, 
  AlignLeft, 
  PenTool, 
  Layers,
  Zap,
  FileDown,
  FileCheck,
  Target
} from 'lucide-react';

const apiKey = ""; // Environment menyediakan API Key secara otomatis

const PURPOSES = [
  { value: "Transformasi", label: "Transformasi", desc: "Mengubah cara berpikir, perilaku, atau hidup pembaca." },
  { value: "Tutorial", label: "Tutorial / How-to", desc: "Memberi panduan langkah demi langkah yang praktis." },
  { value: "Edukasi", label: "Edukasi / Pengetahuan", desc: "Menjelaskan konsep, teori, atau wawasan mendalam." },
  { value: "Inspirasi", label: "Inspirasi & Motivasi", desc: "Membangkitkan semangat lewat cerita atau insight." },
  { value: "Problem Solving", label: "Problem Solving", desc: "Membantu menyelesaikan masalah spesifik pembaca." },
  { value: "Blueprint", label: "Blueprint / Framework", desc: "Memberikan sistem atau metode yang bisa direplikasi." },
  { value: "Referensi", label: "Referensi / Handbook", desc: "Jadi pegangan jangka panjang yang bisa dibuka ulang." },
  { value: "Storytelling", label: "Storytelling & Experience Sharing", desc: "Membagikan pengalaman nyata (studi kasus)." },
  { value: "Persuasi", label: "Persuasi / Thought Leadership", desc: "Mempengaruhi cara pandang pembaca terhadap suatu ide." },
  { value: "Monetisasi", label: "Monetisasi & Authority Building", desc: "Membangun kredibilitas dan peluang bisnis." }
];

// --- Custom UI Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false, loading = false }) => {
  const base = "inline-flex items-center justify-center px-4 py-2 text-sm font-medium transition-all rounded-md focus:outline-none disabled:opacity-50 disabled:pointer-events-none active:scale-95";
  const variants = {
    primary: "bg-black text-white hover:bg-zinc-800 shadow-sm",
    outline: "border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-900",
    ghost: "hover:bg-zinc-100 text-zinc-900",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200",
    secondary: "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 border border-zinc-200",
    success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-md"
  };
  
  return (
    <button onClick={onClick} disabled={disabled || loading} className={`${base} ${variants[variant]} ${className}`}>
      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
      {!loading && children}
    </button>
  );
};

const Card = ({ children, className = "" }) => (
  <div className={`bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden ${className}`}>
    {children}
  </div>
);

// --- AI API Helpers ---

const callGemini = async (prompt, language = "Indonesian") => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
  const systemInstruction = `Anda adalah editor buku dan ghostwriter profesional. Anda HARUS menjawab HANYA dalam bahasa: ${language}. 
  PENTING: Jika diminta daftar (judul/bab/sub-bab), berikan HANYA daftar teks murni, satu per baris. JANGAN berikan kalimat pembuka, JANGAN berikan angka urut, JANGAN berikan tanda bintang mardown (**), JANGAN berikan penjelasan. 
  Jika diminta menulis isi buku, berikan konten yang sangat mendalam, profesional, dan panjang (minimal 5 paragraf per sub-bab). Gunakan bahasa Indonesia yang baku dan persuasif.`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    systemInstruction: { parts: [{ text: systemInstruction }] }
  };

  for (let i = 0; i < 5; i++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('API request failed');
      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
  return "";
};

const generateAIImage = async (prompt) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`;
  const payload = {
    instances: { prompt },
    parameters: { sampleCount: 1 }
  };

  
  for (let i = 0; i < 5; i++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Image generation failed');
      const data = await response.json();
      return `data:image/png;base64,${data.predictions[0].bytesBase64Encoded}`;
    } catch (e) {
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
  return null;
};

// --- Helper for Cleaning AI Output ---
const cleanAiList = (text) => {
  if (typeof text !== 'string') return [];
  return text.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 5 && !line.toLowerCase().includes("ini adalah") && !line.toLowerCase().includes("berikut adalah") && !line.includes("***"))
    .map(line => line.replace(/^[\d\.\-\)\s\*]+/, '').replace(/\*\*+/g, '').trim());
};

// --- Main App Component ---

export default function App() {
  const [topic, setTopic] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [purpose, setPurpose] = useState(PURPOSES[0].value);
  const [recommendedTitles, setRecommendedTitles] = useState([]);
  const [language, setLanguage] = useState("Indonesian");
  const [chapterCount, setChapterCount] = useState(5);
  const [avgSubChapters, setAvgSubChapters] = useState(3);
  const [imageStyle, setImageStyle] = useState("cartoon");
  const [coverImage, setCoverImage] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [writingProgress, setWritingProgress] = useState(0);
  
  const [loading, setLoading] = useState({ 
    title: false, 
    image: false, 
    chapters: false, 
    subChapter: null,
    allSubChapters: false,
    description: false,
    subImage: null,
    fullBook: false,
    exporting: false
  });
  const [error, setError] = useState("");
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
    script.async = true;
    document.body.appendChild(script);
    return () => { if (document.body.contains(script)) document.body.removeChild(script); };
  }, []);

  const isAllSubsGenerated = chapters.length > 0 && chapters.every(c => c.subChapters.length > 0);

  const handleRecommendTitle = async () => {
    if (!topic) return setError("Masukkan topik terlebih dahulu.");
    setLoading(prev => ({ ...prev, title: true }));
    setError("");
    const prompt = `Berikan 10 ide judul ebook persuasif tentang topik: ${topic}. Tujuan: ${purpose}. Bahasa: ${language}. Berikan daftar teks murni saja.`;
    const result = await callGemini(prompt, language);
    const titles = cleanAiList(result).slice(0, 10);
    setRecommendedTitles(titles);
    if (titles.length > 0 && !title) setTitle(titles[0]);
    setLoading(prev => ({ ...prev, title: false }));
  };

  const handleGenerateDescription = async () => {
    if (!title) return setError("Pilih judul terlebih dahulu.");
    setLoading(prev => ({ ...prev, description: true }));
    const prompt = `Buat deskripsi buku persuasif untuk judul "${title}" topik "${topic}" dengan tujuan "${purpose}". Bahasa: ${language}. Berikan 2 paragraf saja.`;
    const result = await callGemini(prompt, language);
    setDescription(result.replace(/\*\*+/g, '').trim());
    setLoading(prev => ({ ...prev, description: false }));
  };

  const handleGenerateImage = async () => {
    if (!title) return setError("Tentukan judul terlebih dahulu.");
    setLoading(prev => ({ ...prev, image: true }));
    const imagePrompt = `High quality book cover, style: ${imageStyle}, theme: ${title}, context: ${purpose}. Minimalist, aesthetic, no text.`;
    const imageUrl = await generateAIImage(imagePrompt);
    if (imageUrl) setCoverImage(imageUrl);
    else setError("Gagal membuat cover.");
    setLoading(prev => ({ ...prev, image: false }));
  };

  const handleGenerateChapters = async () => {
    if (!title) return setError("Tentukan judul ebook terlebih dahulu.");
    setLoading(prev => ({ ...prev, chapters: true }));
    const prompt = `Buat daftar ${chapterCount} nama bab untuk ebook "${title}" dengan tujuan "${purpose}". Bahasa: ${language}. Berikan daftar teks murni tanpa angka.`;
    const result = await callGemini(prompt, language);
    const cleaned = cleanAiList(result).slice(0, chapterCount);
    
    setChapters(cleaned.map(name => ({ 
      id: crypto.randomUUID(), 
      name, 
      subChapters: [],
      imageUrl: null
    })));
    setLoading(prev => ({ ...prev, chapters: false }));
  };

  const handleGenerateSubChapters = async (chapterId) => {
    setLoading(prev => ({ ...prev, subChapter: chapterId }));
    const chapter = chapters.find(c => c.id === chapterId);
    const count = Math.max(1, avgSubChapters + (Math.floor(Math.random() * 3) - 1));
    const prompt = `Buat daftar ${count} sub-bab untuk bab "${chapter.name}" buku "${title}". Bahasa: ${language}. Teks murni tanpa angka.`;
    const result = await callGemini(prompt, language);
    const subs = cleanAiList(result).map(title => ({ id: crypto.randomUUID(), title, content: "", imageUrl: null }));
    setChapters(prev => prev.map(c => c.id === chapterId ? { ...c, subChapters: subs } : c));
    setLoading(prev => ({ ...prev, subChapter: null }));
  };

  const handleGenerateAllSubChapters = async () => {
    if (chapters.length === 0) return setError("Generate bab dahulu.");
    setLoading(prev => ({ ...prev, allSubChapters: true }));
    try {
      const updatedChapters = await Promise.all(chapters.map(async (chapter) => {
        const count = Math.max(1, avgSubChapters + (Math.floor(Math.random() * 3) - 1));
        const prompt = `Buat daftar ${count} sub-bab untuk bab "${chapter.name}" buku "${title}". Bahasa: ${language}. Teks murni tanpa angka.`;
        const result = await callGemini(prompt, language);
        const subs = cleanAiList(result).map(title => ({ id: crypto.randomUUID(), title, content: "", imageUrl: null }));
        return { ...chapter, subChapters: subs };
      }));
      setChapters(updatedChapters);
    } catch (err) { setError("Gagal mengisi sub-bab."); }
    finally { setLoading(prev => ({ ...prev, allSubChapters: false })); }
  };

  const handleWriteFullBook = async () => {
    if (!isAllSubsGenerated) return setError("Lengkapi struktur bab dan sub-bab.");
    setLoading(prev => ({ ...prev, fullBook: true }));
    setWritingProgress(0);
    setError("");

    try {
      const tasks = chapters.flatMap(chapter => chapter.subChapters.map(sub => ({ chapter, sub })));
      let completed = 0;

      // Parallel execution for speed
      const results = await Promise.all(tasks.map(async (task) => {
        const prompt = `Tuliskan isi konten buku yang SANGAT mendetail (minimal 600 kata, 5-8 paragraf) untuk sub-bab "${task.sub.title}" dalam bab "${task.chapter.name}" untuk buku berjudul "${title}". Fokus pada tujuan: ${purpose}. Bahasa: ${language}. Gunakan paragraf yang jelas.`;
        const content = await callGemini(prompt, language);
        completed++;
        setWritingProgress(Math.floor((completed / tasks.length) * 100));
        return { subId: task.sub.id, content: content.replace(/\*\*+/g, '').trim() };
      }));

      setChapters(prev => prev.map(chapter => ({
        ...chapter,
        subChapters: chapter.subChapters.map(sub => {
          const match = results.find(r => r.subId === sub.id);
          return match ? { ...sub, content: match.content } : sub;
        })
      })));
      setError("Berhasil! Seluruh isi buku telah ditulis oleh AI.");
    } catch (err) { setError("Terjadi gangguan jaringan saat menulis."); }
    finally { setLoading(prev => ({ ...prev, fullBook: false })); }
  };

  const handleGenerateSubImage = async (chapterId, subId) => {
    setLoading(prev => ({ ...prev, subImage: subId }));
    const chapter = chapters.find(c => c.id === chapterId);
    const sub = chapter.subChapters.find(s => s.id === subId);
    const imagePrompt = `Illustration for "${sub.title}" in book "${title}", style: ${imageStyle}. Symbolic, clean. No text.`;
    const imageUrl = await generateAIImage(imagePrompt);
    if (imageUrl) {
        setChapters(prev => prev.map(c => c.id === chapterId ? {
            ...c,
            subChapters: c.subChapters.map(s => s.id === subId ? { ...s, imageUrl } : s)
        } : c));
    }
    setLoading(prev => ({ ...prev, subImage: null }));
  };

  const generateHTMLForExport = () => {
    return `
      <div style="font-family: 'Times New Roman', serif; padding: 50px; line-height: 1.8; color: #000; max-width: 900px; margin: auto;">
        <div style="text-align: center; margin-bottom: 80px;">
          <h1 style="font-size: 44px; margin-bottom: 10px;">${title || 'Untitled Book'}</h1>
          <p style="font-size: 14px; text-transform: uppercase; letter-spacing: 2px;">Tujuan Buku: ${purpose}</p>
          <div style="margin: 30px auto; max-width: 700px; font-size: 18px; line-height: 1.6; text-align: justify;">${description || 'No description provided.'}</div>
          ${coverImage ? `<img src="${coverImage}" style="width: 100%; max-width: 600px; margin-top: 40px; border: 1px solid #ddd;" />` : ''}
        </div>
        <div style="page-break-after: always;"></div>
        <h2 style="border-bottom: 1px solid #000; padding-bottom: 10px;">Daftar Isi</h2>
        ${chapters.map((ch, i) => `
          <div style="margin: 20px 0;">
            <div style="font-weight: bold; font-size: 20px;">Bab ${i+1}: ${ch.name}</div>
            ${ch.subChapters.map(s => `<div style="margin-left: 20px; font-size: 16px; color: #444; margin-top: 5px;">• ${s.title}</div>`).join('')}
          </div>
        `).join('')}
        <div style="page-break-after: always;"></div>
        ${chapters.map((ch, i) => `
          <div style="margin-top: 60px;">
            <h2 style="font-size: 32px; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 30px;">Bab ${i+1}: ${ch.name}</h2>
            ${ch.subChapters.map(sub => `
              <div style="margin-top: 40px; page-break-inside: avoid;">
                <h3 style="font-size: 24px; color: #333; margin-bottom: 15px; border-left: 5px solid #000; padding-left: 15px;">${sub.title}</h3>
                ${sub.imageUrl ? `<img src="${sub.imageUrl}" style="width: 100%; max-width: 500px; border-radius: 8px; margin-bottom: 25px; display: block; margin-left: auto; margin-right: auto;" />` : ''}
                <div style="text-align: justify; font-size: 17px; white-space: pre-wrap; line-height: 1.8;">${sub.content || '[Konten belum ditulis. Silakan gunakan fitur Tulis Buku Full.]'}</div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>
    `;
  };

  const exportPDF = () => {
    if (!window.html2pdf) return setError("Gagal memuat library PDF. Silakan refresh halaman.");
    setLoading(prev => ({ ...prev, exporting: true }));
    const element = document.createElement('div');
    element.innerHTML = generateHTMLForExport();
    const filename = `${title || 'ebook'}.pdf`.replace(/[^a-z0-9_\-\.]/gi, '_');
    
    window.html2pdf().from(element).set({
      margin: 1, 
      filename: filename, 
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true }, 
      jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    }).save().then(() => {
        setLoading(prev => ({ ...prev, exporting: false }));
        setShowExportMenu(false);
    });
  };

  const exportDOCX = () => {
    const content = generateHTMLForExport();
    const filename = `${title || 'ebook'}.doc`.replace(/[^a-z0-9_\-\.]/gi, '_');
    const blob = new Blob(['\ufeff', `<html><head><meta charset='utf-8'></head><body>${content}</body></html>`], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setShowExportMenu(false);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 bg-white/80 backdrop-blur p-4 border rounded-2xl shadow-sm z-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-black rounded-xl shadow-lg"><BookOpen className="w-6 h-6 text-white" /></div>
            <div>
              <h1 className="text-xl font-bold">AI Ebook Maker Pro</h1>
              <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Professional Authoring Suite</p>
            </div>
          </div>
          <div className="flex gap-2 relative">
            {isAllSubsGenerated && (
                <Button variant="success" onClick={handleWriteFullBook} loading={loading.fullBook}>
                    <PenTool className="w-4 h-4 mr-2" /> Tulis Buku Full {loading.fullBook && `(${writingProgress}%)`}
                </Button>
            )}
            <div className="relative">
                <Button variant="primary" onClick={() => setShowExportMenu(!showExportMenu)} disabled={!title}>
                  <Download className="w-4 h-4 mr-2" /> Download
                </Button>
                {showExportMenu && (
                  <div className="absolute right-0 top-12 w-52 bg-white border rounded-xl shadow-2xl z-50 py-2 animate-in fade-in slide-in-from-top-2">
                    <button onClick={exportPDF} className="w-full text-left px-4 py-3 hover:bg-zinc-50 text-sm flex items-center gap-3 transition-colors">
                        <FileDown className="w-5 h-5 text-red-500"/>
                        <div>
                            <div className="font-bold">PDF Document</div>
                            <div className="text-[10px] text-zinc-400">Siap Cetak</div>
                        </div>
                    </button>
                    <button onClick={exportDOCX} className="w-full text-left px-4 py-3 hover:bg-zinc-50 text-sm flex items-center gap-3 transition-colors">
                        <FileCheck className="w-5 h-5 text-blue-500"/>
                        <div>
                            <div className="font-bold">Word Document</div>
                            <div className="text-[10px] text-zinc-400">Edit Lanjutan</div>
                        </div>
                    </button>
                  </div>
                )}
            </div>
          </div>
        </div>

        {error && <div className="p-4 bg-zinc-900 text-white rounded-xl text-center text-sm font-bold shadow-xl animate-in zoom-in">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Config */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Tujuan Buku</label>
                  <select className="w-full border rounded-lg px-3 py-2.5 text-sm bg-zinc-50 outline-none focus:ring-2 focus:ring-black transition-all" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                    {PURPOSES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase flex justify-between">Total Bab: <span className="text-black font-mono">{chapterCount}</span></label>
                  <input type="range" min="1" max="15" value={chapterCount} onChange={(e) => setChapterCount(parseInt(e.target.value))} className="w-full accent-black h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase flex justify-between">Avg Sub-bab: <span className="text-black font-mono">{avgSubChapters}</span></label>
                  <input type="range" min="1" max="8" value={avgSubChapters} onChange={(e) => setAvgSubChapters(parseInt(e.target.value))} className="w-full accent-black h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer" />
                </div>
              </div>
              <div className="pt-4 border-t space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase">Topik Utama</label>
                  <input className="w-full border p-2.5 rounded-lg text-sm bg-zinc-50 focus:ring-2 focus:ring-black outline-none transition-all" placeholder="Misal: Trading Syariah..." value={topic} onChange={(e) => setTopic(e.target.value)} />
                </div>
                <Button variant="primary" className="w-full" onClick={handleRecommendTitle} loading={loading.title}>Generate Judul</Button>
              </div>
              {recommendedTitles.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {recommendedTitles.map((t, i) => (
                    <label key={i} className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${title === t ? 'bg-black text-white shadow-lg scale-[1.02]' : 'bg-white hover:bg-zinc-50'}`}>
                      <input type="radio" checked={title === t} onChange={() => setTitle(t)} className="mt-0.5 accent-white h-3 w-3" />
                      <span className="font-bold leading-tight">{t}</span>
                    </label>
                  ))}
                </div>
              )}
              <div className="pt-4 border-t space-y-3">
                <label className="text-[10px] font-bold text-zinc-400 uppercase">Deskripsi / Blurb</label>
                <textarea className="w-full border p-3 rounded-lg text-sm bg-zinc-50 min-h-[120px] focus:ring-2 focus:ring-black outline-none transition-all" placeholder="Deskripsi buku..." value={description} onChange={(e) => setDescription(e.target.value)} />
                <Button variant="outline" className="w-full text-xs" onClick={handleGenerateDescription} loading={loading.description}>Auto-Generate Deskripsi</Button>
              </div>
              <Button variant="outline" className="w-full border-dashed border-zinc-300" onClick={handleGenerateImage} loading={loading.image} disabled={!title}><ImageIcon className="w-4 h-4 mr-2" /> Buat Gambar Cover</Button>
            </Card>
            {coverImage && (
                <Card className="p-1 shadow-lg border-2 border-zinc-900 group relative">
                    <img src={coverImage} className="w-full aspect-[3/4] object-cover rounded-lg" alt="Cover"/>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                        <span className="text-white text-[10px] font-bold tracking-widest uppercase">Ebook Cover Preview</span>
                    </div>
                </Card>
            )}
          </div>

          {/* Structure */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="p-8">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8 border-b pb-4">
                <h2 className="font-bold text-xl flex items-center gap-3"><FileText className="w-6 h-6 text-zinc-400" /> Struktur Buku</h2>
                <div className="flex gap-2 w-full sm:w-auto">
                  <Button onClick={handleGenerateChapters} loading={loading.chapters} disabled={!title}>Generate Bab</Button>
                  {chapters.length > 0 && <Button variant="secondary" onClick={handleGenerateAllSubChapters} loading={loading.allSubChapters}><Zap className="w-4 h-4 mr-1 text-amber-500 fill-amber-500" /> Auto-Fill Sub-Bab</Button>}
                </div>
              </div>
              {chapters.length === 0 ? (
                <div className="text-center py-24 bg-zinc-50 border-2 border-dashed rounded-[2rem] text-zinc-400 text-sm animate-in fade-in">
                    <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-10" />
                    Belum ada struktur. Masukkan topik dan pilih judul untuk memulai.
                </div>
              ) : (
                <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                  {chapters.map((chapter, i) => (
                    <div key={chapter.id} className="relative pl-10 group">
                      <div className="absolute left-3.5 top-0 bottom-0 w-[2px] bg-zinc-100 group-hover:bg-zinc-200 transition-colors" />
                      <div className="absolute left-1.5 top-2 w-5 h-5 rounded-full bg-black border-4 border-zinc-50 z-10" />
                      <div className="bg-white border rounded-2xl p-6 shadow-sm hover:shadow-md transition-all space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <span className="text-[10px] font-black text-zinc-300 uppercase tracking-widest block mb-1">Bab {i+1}</span>
                            <input className="w-full text-xl font-black bg-transparent border-none focus:ring-0 p-0" value={chapter.name} onChange={(e) => setChapters(prev => prev.map(c => c.id === chapter.id ? {...c, name: e.target.value} : c))} />
                          </div>
                          <button onClick={() => handleGenerateSubChapters(chapter.id)} className="p-2.5 hover:bg-zinc-100 rounded-xl text-zinc-400 transition-all active:scale-90" title="Tambah Sub-bab Manual">{loading.subChapter === chapter.id ? <Loader2 className="w-5 h-5 animate-spin"/> : <Plus className="w-5 h-5" />}</button>
                        </div>
                        <div className="space-y-3">
                          {chapter.subChapters.map((sub, sIdx) => (
                            <div key={sub.id} className="flex flex-col bg-zinc-50 border border-zinc-100 rounded-xl p-4 group/sub hover:border-zinc-300 transition-all">
                              <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full shrink-0 ${sub.content ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-zinc-300'}`} />
                                <input className="flex-1 text-sm font-bold bg-transparent border-none focus:ring-0 p-0" value={sub.title} onChange={(e) => setChapters(prev => prev.map(c => c.id === chapter.id ? {...c, subChapters: c.subChapters.map(s => s.id === sub.id ? {...s, title: e.target.value} : s)} : c))} />
                                <div className="flex items-center gap-1 opacity-0 group-hover/sub:opacity-100 transition-opacity">
                                    <button onClick={() => handleGenerateSubImage(chapter.id, sub.id)} className="p-1.5 hover:bg-white rounded-lg text-zinc-400 hover:text-black transition-colors" title="Generate Image untuk Sub ini">
                                        {loading.subImage === sub.id ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <ImageIcon className="w-3.5 h-3.5"/>}
                                    </button>
                                    <button className="p-1.5 hover:bg-white rounded-lg text-zinc-300 hover:text-red-500 transition-colors" onClick={() => setChapters(prev => prev.map(c => c.id === chapter.id ? {...c, subChapters: c.subChapters.filter(s => s.id !== sub.id)} : c))}><Trash2 className="w-3.5 h-3.5"/></button>
                                </div>
                              </div>
                              {sub.imageUrl && <div className="mt-3 rounded-lg overflow-hidden border border-zinc-200 shadow-inner h-24 w-full"><img src={sub.imageUrl} className="w-full h-full object-cover" /></div>}
                              {sub.content && <div className="mt-2 text-[10px] text-zinc-400 line-clamp-2 italic leading-relaxed">Konten tertulis: {sub.content.substring(0, 80)}...</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
            <div className="bg-zinc-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden group">
              <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4 border border-white/20">
                    <PenTool className="w-3 h-3" /> Ghostwriter AI Mode
                  </div>
                  <h3 className="text-3xl font-black mb-4 tracking-tight">Finalisasi & Penulisan Penuh</h3>
                  <p className="text-zinc-400 mb-8 max-w-md text-sm leading-relaxed">AI Ghostwriter akan menulis ribuan kata konten asli untuk setiap bagian buku Anda secara simultan. Hasilnya siap didownload dalam format profesional.</p>
                  <Button className="bg-white text-black px-12 py-8 text-xl font-black border-0 hover:bg-zinc-200 transition-all transform hover:scale-105" onClick={handleWriteFullBook} loading={loading.fullBook} disabled={!isAllSubsGenerated}>TULIS BUKU FULL SEKARANG</Button>
              </div>
              <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-zinc-800 rounded-full blur-[120px] opacity-50 group-hover:bg-zinc-700 transition-all duration-700" />
              <div className="absolute top-10 right-10 w-20 h-20 bg-emerald-500/20 rounded-full blur-3xl" />
            </div>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e4e4e7; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #a1a1aa; }
        input[type=range] { -webkit-appearance: none; height: 4px; background: #e4e4e7; border-radius: 2px; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; height: 16px; width: 16px; border-radius: 50%; background: #000; border: 3px solid #fff; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
      `}} />
    </div>
  );
}