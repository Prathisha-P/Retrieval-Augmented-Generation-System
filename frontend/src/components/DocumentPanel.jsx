import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useStore } from '../store'
import toast from 'react-hot-toast'

const C = { bg:'#0a0a0f',surface:'#111118',border:'#1e1e2e',accent:'#00d4ff',accent2:'#7c3aed',accent3:'#10b981',text:'#e2e8f0',muted:'#64748b' }
const COLORS = ['#00d4ff','#7c3aed','#10b981','#f59e0b','#ef4444','#ec4899']

export default function DocumentPanel() {
  const { documents, uploadDocuments, deleteDocument } = useStore()
  const [uploading, setUploading] = useState(false)

  const onDrop = useCallback(async (files) => {
    if(!files.length) return
    setUploading(true)
    const t = toast.loading(`Indexing ${files.length} file(s)...`)
    try {
      const res = await uploadDocuments(files)
      toast.dismiss(t)
      const ok = res.results.filter(r=>r.status==='indexed').length
      const fail = res.results.filter(r=>r.status==='error').length
      if(ok) toast.success(`✅ Indexed ${ok} document(s)`)
      if(fail) toast.error(`❌ ${fail} failed`)
    } catch(e) {
      toast.dismiss(t)
      toast.error('Upload failed: '+e.message)
    }
    setUploading(false)
  },[uploadDocuments])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept:{ 'application/pdf':['.pdf'],'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx'],'text/plain':['.txt'],'text/markdown':['.md'],'text/csv':['.csv'] },
    multiple:true,disabled:uploading
  })

  const del = async (doc) => {
    if(!confirm(`Delete "${doc.filename}"?`)) return
    await deleteDocument(doc.doc_id)
    toast.success(`Deleted ${doc.filename}`)
  }

  const total = { chunks: documents.reduce((s,d)=>s+d.chunks,0), pages: documents.reduce((s,d)=>s+d.pages,0) }

  return (
    <div style={{ flex:1,padding:24,overflowY:'auto' }}>
      <h2 style={{ color:C.text,fontSize:20,fontWeight:700,marginBottom:4 }}>📚 Document Hub</h2>
      <p style={{ color:C.muted,fontSize:12,marginBottom:20 }}>Upload PDFs, DOCX, TXT, MD, or CSV. They'll be chunked and indexed locally — no data leaves your machine (except queries to Groq).</p>

      {/* Stats */}
      <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:22 }}>
        {[
          {label:'Documents',value:documents.length,color:C.accent},
          {label:'Total Pages',value:total.pages,color:C.accent2},
          {label:'Vector Chunks',value:total.chunks,color:C.accent3},
          {label:'Embed Model',value:'MiniLM-L6',color:'#f59e0b'},
        ].map(s=>(
          <div key={s.label} style={{ background:C.surface,border:`1px solid ${s.color}33`,borderRadius:10,padding:'14px 16px' }}>
            <div style={{ color:C.muted,fontSize:10,textTransform:'uppercase',letterSpacing:1,marginBottom:4 }}>{s.label}</div>
            <div style={{ color:s.color,fontSize:22,fontWeight:700 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Drop zone */}
      <div {...getRootProps()} style={{
        border:`2px dashed ${isDragActive?C.accent:'#1e1e2e'}`,
        borderRadius:12,padding:'32px 20px',textAlign:'center',
        background:isDragActive?`${C.accent}08`:C.surface,
        cursor:'pointer',marginBottom:22,transition:'all 0.2s',
      }}>
        <input {...getInputProps()}/>
        <div style={{ fontSize:36,marginBottom:10 }}>{uploading?'⏳':'📂'}</div>
        <div style={{ color:C.text,fontWeight:700,fontSize:14,marginBottom:5 }}>
          {isDragActive?'Drop files here...' : uploading?'Indexing — please wait...' : 'Drag & drop files here or click to browse'}
        </div>
        <div style={{ color:C.muted,fontSize:11 }}>PDF · DOCX · TXT · MD · CSV — Max 50MB per file</div>
      </div>

      {/* Document cards */}
      {documents.length>0 && (
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:14 }}>
          {documents.map((doc,idx)=>{
            const color=COLORS[idx%COLORS.length]
            return (
              <div key={doc.doc_id} className="slide-up" style={{
                background:C.surface,border:`1px solid ${C.border}`,
                borderTop:`3px solid ${color}`,borderRadius:11,padding:18,
              }}>
                <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12 }}>
                  <span style={{ fontSize:28 }}>📄</span>
                  <button onClick={()=>del(doc)} style={{
                    background:'none',border:`1px solid ${C.border}`,color:C.muted,
                    cursor:'pointer',borderRadius:6,padding:'3px 8px',fontSize:11,
                  }}>🗑 Delete</button>
                </div>
                <div style={{ color:C.text,fontWeight:700,fontSize:13,marginBottom:3,wordBreak:'break-word' }}>{doc.filename}</div>
                <div style={{ color:C.muted,fontSize:11,marginBottom:14 }}>{(doc.file_size/1024).toFixed(0)} KB · {doc.pages} pages</div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:7 }}>
                  {[['Chunks',doc.chunks],['Pages',doc.pages],['Tokens',`~${doc.chunks*200}`],['Status',doc.status==='indexed'?'✓ Ready':doc.status]].map(([l,v])=>(
                    <div key={l} style={{ background:C.bg,borderRadius:7,padding:'7px 9px' }}>
                      <div style={{ color:C.muted,fontSize:9,textTransform:'uppercase',letterSpacing:1 }}>{l}</div>
                      <div style={{ color,fontWeight:700,fontSize:13 }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {documents.length===0&&(
        <div style={{ textAlign:'center',color:C.muted,fontSize:13,marginTop:40 }}>
          No documents indexed yet. Drop your first file above ↑
        </div>
      )}
    </div>
  )
}
