import { toast } from "sonner";

function sanitizeImageFileName(rawName) {
  const trimmed = String(rawName || "image.jpg").trim();
  const lastDot = trimmed.lastIndexOf(".");
  const base = (lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed)
    .replace(/\s+/g, "-")
    .replace(/[\/\\?%*:|"<>^]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "image";
  const ext = lastDot > 0 ? trimmed.slice(lastDot) : ".jpg";
  return `${base}${ext}`;
}

export default class SimpleImage {
  static get toolbox() {
    return {
      title: 'Image',
      icon: '<svg width="17" height="15" viewBox="0 0 336 276" xmlns="http://www.w3.org/2000/svg"><path d="M291 150V79c0-19-15-34-34-34H79c-19 0-34 15-34 34v42l67-44 81 72 56-29 42 30zm0 52l-43-30-56 30-81-67-66 39v23c0 19 15 34 34 34h178c17 0 31-13 34-29zM79 0h178c44 0 79 35 79 79v118c0 44-35 79-79 79H79c-44 0-79-35-79-79V79C0 35 35 0 79 0z"/></svg>'
    };
  }

  constructor({ data, api }) {
    this.data = data;
    this.api = api;
    this.wrapper = undefined;
    this.relativeLocation = undefined;
  }
  
  render() {
    this.wrapper = document.createElement('div');
    
    this.wrapper.classList.add('text-dark-primary/75');
    if (this.data && this.data.file && this.data.file.url){
      this._createImage(this.data.file.url)
      return this.wrapper;
    }
    const input = document.createElement('input');
    
    this.wrapper.appendChild(input);
    input.setAttribute("type", "file")
    input.setAttribute("accept", "image/png,image/jpeg,image/jpg,image/webp")
    input.addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (file) {
        const statusEl = document.createElement('p');
        statusEl.textContent = 'Mengunggah gambar...';
        statusEl.className = 'text-sm text-blue-primary italic my-2';
        this.wrapper.appendChild(statusEl);
        try{
          const safeFileName = sanitizeImageFileName(file.name);
          const articleId = window.location.pathname.split("/admin/editor/")[1] 
          let res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/core/articles/${Number(articleId)}/images`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                fileName: safeFileName,
                contentType: file.type,
              })
            })
          let jsonData = await res.json().catch(() => null)
          if (!res.ok) {
            const reason = jsonData?.data?.error ?? res.statusText
            const traceId = jsonData?._id ? ` (${jsonData._id})` : ""
            throw new Error(`${res.status} ${reason}${traceId}`)
          }
          
          const { url, location } = jsonData.data
          res = await fetch(url, {
            headers: {
              "Content-Type": file.type
            },
            method: 'PUT',
            body: file,
          })
          if (!res.ok) throw new Error(`Gagal mengunggah ke penyimpanan (${res.status})`)
          statusEl.remove();
          this._createImage(location)
        } catch (err){
          statusEl.remove();
          console.error(err)
          toast.error(`Gagal mengunggah gambar: ${err.message}`)
        }
      }
    });
    input.click()
    return this.wrapper;
  }

  save(blockContent){
    const img = blockContent.querySelector('img')
    const caption = blockContent.querySelector('input[type="text"]')
    
    return {
      file:{
        url: img ? img.id : ""
      },
      caption: caption ? caption.value : "",
    }
  }

  _createImage(url) {
    const image = document.createElement('img');
    const caption = document.createElement('input');
    const imgInput = this.wrapper.querySelector('input[type="file"]')
    image.id = url
    image.src = process.env.NEXT_PUBLIC_GCLOUD_PREFIX + url;
    caption.type = 'text';
    caption.placeholder = 'Caption...';
    caption.value = this.data && this.data.caption ? this.data.caption : '';
    caption.className = "w-full mt-2 p-2 bg-slate-100"
    this.wrapper.appendChild(image);
    this.wrapper.appendChild(caption);
    if(imgInput) imgInput.remove()
  }

  validate(savedData) {
    if (!savedData?.file?.url?.trim()) {
      return false;
    }

    return true;
  }
}