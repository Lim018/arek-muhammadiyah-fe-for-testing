import React, { useState, useEffect } from 'react';
import { useQuill } from 'react-quilljs';
import 'quill/dist/quill.snow.css'; 

const QuillEditor = ({ value, onChange, modules, formats, placeholder, style }) => {
  const { quill, quillRef } = useQuill({ theme: 'snow', modules, formats, placeholder });
  useEffect(() => {
    if (quill && value !== quill.root.innerHTML) {
        if (value === '' && quill.root.innerHTML === '<p><br></p>') return;
        quill.clipboard.dangerouslyPasteHTML(value || '');
    }
  }, [quill, value]);
  useEffect(() => {
    if (!quill) return;
    const handleChange = (delta, oldDelta, source) => {
      if (source === 'user') onChange(quill.root.innerHTML);
    };
    quill.on('text-change', handleChange);
    return () => quill.off('text-change', handleChange);
  }, [quill, onChange]);
  return <div style={style}><div ref={quillRef} /></div>;
};

function Artikel({ token }) {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('semua');
  const [selectedStatus, setSelectedStatus] = useState('semua');
  
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  
  const [formData, setFormData] = useState({ title: '', content: '', category_id: null, feature_image: '', is_published: false });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, false] }], ['bold', 'italic', 'underline'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['link', 'image'], ['clean']
    ]
  };
  const formats = ['header', 'bold', 'italic', 'underline', 'list', 'bullet', 'link', 'image'];

  useEffect(() => {
    if (token) { fetchArticles(); fetchCategories(); }
  }, [token, selectedCategory, selectedStatus]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/categories', { headers: { 'Authorization': `Bearer ${token}` } });
      const result = await response.json();
      if (result.success) setCategories(result.data || []);
    } catch (error) { console.error(error); }
  };

  const fetchArticles = async () => {
    try {
      setLoading(true);
      let url = 'http://localhost:8080/api/articles?page=1&limit=1000';
      if (selectedStatus !== 'semua') url += `&published=${selectedStatus === 'published'}`;
      const response = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
      const result = await response.json();
      if (result.success) setArticles(result.data || []);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleOpenModal = (article = null) => {
    if (article) {
      setEditingArticle(article);
      setFormData({
        title: article.title, content: article.content,
        category_id: article.category_id || null, feature_image: article.feature_image || '',
        is_published: article.is_published
      });
    } else {
      setEditingArticle(null);
      setFormData({ title: '', content: '', category_id: null, feature_image: '', is_published: false });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingArticle(null);
    setFormErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setIsSubmitting(true);
    try {
      const url = editingArticle ? `http://localhost:8080/api/articles/${editingArticle.id}` : 'http://localhost:8080/api/articles';
      const method = editingArticle ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method, headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error('Gagal menyimpan');
      alert('Berhasil!');
      handleCloseModal();
      fetchArticles();
    } catch (error) { alert(error.message); } finally { setIsSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus artikel ini?')) return;
    try {
      await fetch(`http://localhost:8080/api/articles/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      fetchArticles();
    } catch (error) { alert(error.message); }
  };

  const handleViewDetail = async (id) => {
    setShowDetailModal(true); setLoadingDetail(true);
    try {
        const res = await fetch(`http://localhost:8080/api/articles/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const json = await res.json();
        if (json.success) setSelectedArticle(json.data);
    } catch(e) { console.error(e); } finally { setLoadingDetail(false); }
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'semua' || (article.category_id && article.category_id.toString() === selectedCategory);
    return matchesSearch && matchesCategory;
  });

  const formatDate = (str) => str ? new Date(str).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
  const stripHtml = (html) => { const tmp = document.createElement('DIV'); tmp.innerHTML = html; return tmp.textContent || ''; };

  const stats = {
    total: articles.length,
    published: articles.filter(a => a.is_published).length,
    draft: articles.filter(a => !a.is_published).length
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 className="page-title">Artikel</h1>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Kelola konten dan berita</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><h3>Total</h3><div className="stat-value">{stats.total}</div></div>
        <div className="stat-card"><h3>Published</h3><div className="stat-value" style={{color:'#10b981'}}>{stats.published}</div></div>
        <div className="stat-card"><h3>Draft</h3><div className="stat-value" style={{color:'#6b7280'}}>{stats.draft}</div></div>
      </div>

      <div className="page-container">
        <div className="page-header-content">
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
            <input 
              type="text" placeholder="Cari artikel..." 
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              style={{ flex: 1, padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px' }}
            />
            <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} style={{ padding: '10px', border:'1px solid #d1d5db', borderRadius:'8px'}}>
              <option value="semua">Semua Kategori</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn-primary" onClick={() => handleOpenModal()}>+ Buat Artikel</button>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Judul</th>
                <th>Kategori</th>
                <th>Penulis</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th style={{textAlign:'center'}}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan="6" style={{textAlign:'center', padding:'40px'}}>Loading...</td></tr> :
               filteredArticles.map(article => (
                 <tr key={article.id}>
                   <td>
                     <strong>{article.title}</strong>
                     <div className="sub-text">{stripHtml(article.content).substring(0, 60)}...</div>
                   </td>
                   <td>
                     {article.category ? <span style={{fontSize:'12px', padding:'4px 8px', background: article.category.color+'20', color:article.category.color, borderRadius:'4px'}}>{article.category.name}</span> : '-'}
                   </td>
                   <td>{article.user?.name || '-'}</td>
                   <td>
                     <span style={{
                       padding: '6px 12px', borderRadius: '99px', fontSize: '12px', fontWeight: '600',
                       background: article.is_published ? '#d1fae5' : '#f3f4f6',
                       color: article.is_published ? '#065f46' : '#374151'
                     }}>
                       {article.is_published ? 'Published' : 'Draft'}
                     </span>
                   </td>
                   <td style={{color:'#6b7280'}}>{formatDate(article.created_at)}</td>
                   <td>
                      <div className="action-buttons" style={{justifyContent:'center'}}>
                        <button className="btn-action-icon btn-view" onClick={() => handleViewDetail(article.id)}><svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg></button>
                        <button className="btn-action-icon btn-edit" onClick={() => handleOpenModal(article)}><svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg></button>
                        <button className="btn-action-icon btn-delete" onClick={() => handleDelete(article.id)}><svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                      </div>
                   </td>
                 </tr>
               ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form & Detail omitted for brevity but functionality preserved */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth:'900px'}}>
            <div className="modal-header"><h2>{editingArticle?'Edit':'Baru'}</h2><button className="modal-close" onClick={handleCloseModal}>×</button></div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group"><label>Judul</label><input type="text" value={formData.title} onChange={e=>setFormData({...formData, title:e.target.value})} /></div>
                <div className="form-group"><label>Kategori</label><select value={formData.category_id||''} onChange={e=>setFormData({...formData, category_id:e.target.value})}><option value="">Pilih</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label>Isi</label><QuillEditor value={formData.content} onChange={v=>setFormData({...formData, content:v})} modules={modules} formats={formats} style={{height:'200px'}} /></div>
                <div style={{marginTop:'60px'}}><label><input type="checkbox" checked={formData.is_published} onChange={e=>setFormData({...formData, is_published:e.target.checked})}/> Publish?</label></div>
                <div className="modal-footer"><button type="button" className="btn-secondary" onClick={handleCloseModal}>Batal</button><button type="submit" className="btn-primary">Simpan</button></div>
              </form>
            </div>
          </div>
        </div>
      )}
      
      {showDetailModal && selectedArticle && (
          <div className="modal-overlay" onClick={()=>setShowDetailModal(false)}>
              <div className="modal-content" style={{maxWidth:'800px', padding:'24px'}}>
                  <h1>{selectedArticle.title}</h1>
                  <div dangerouslySetInnerHTML={{__html: selectedArticle.content}} style={{marginTop:'20px'}} />
              </div>
          </div>
      )}
    </div>
  );
}
export default Artikel;