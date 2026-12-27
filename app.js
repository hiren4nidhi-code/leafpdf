const tabs = document.querySelectorAll(".mode-tab");
const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const dropTitle = document.getElementById("dropTitle");
const dropHint = document.getElementById("dropHint");
const compressionSelect = document.getElementById("compressionLevel");
const compressionHint = document.getElementById("compressionHint");
const targetSizeControls = document.getElementById("targetSizeControls");
const targetKbInput = document.getElementById("targetKbInput");
const presetBtns = document.querySelectorAll(".preset-btn");
const customFilenameInput = document.getElementById("customFilenameInput");
const fileListEl = document.getElementById("fileList");
const statusBox = document.getElementById("statusBox");
const clearBtn = document.getElementById("clearBtn");
const convertBtn = document.getElementById("convertBtn");

if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
}

const BRAND_PREFIX = "LeafPDF";

function sanitizeFileStem(name) {
  return (name || "document")
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "document";
}

function buildDownloadName(files, suffix, ext) {
  const rawCustom = customFilenameInput ? customFilenameInput.value.trim() : "";
  const stem = rawCustom
    ? sanitizeFileStem(rawCustom)
    : files && files.length === 1
    ? sanitizeFileStem(files[0].name)
    : "batch";

  const normalizedStem = stem.toLowerCase().startsWith("leafpdf-")
    ? stem.slice("leafpdf-".length) || "document"
    : stem;

  return `${BRAND_PREFIX}-${normalizedStem}-${suffix}.${ext}`;
}

const MODE_CONFIG = {
  image: {
    accept: "image/*",
    title: "Select images or drag and drop them here",
    hint: "Supported: JPG, PNG, WebP (Multiple files allowed)",
    badge: "IMG",
    actionLabel: "Convert & Download PDF"
  },
  docx: {
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    title: "Select a Word (.docx) file or drop it here",
    hint: "Supported: .docx files (Text content will be converted to PDF)",
    badge: "DOCX",
    actionLabel: "Convert & Download PDF"
  },
  txt: {
    accept: ".txt,text/plain",
    title: "Select a text (.txt) file or drop it here",
    hint: "Supported: .txt files (Multiple files supported)",
    badge: "TXT",
    actionLabel: "Convert & Download PDF"
  },
  compress: {
    accept: "application/pdf,image/*",
    title: "Select a PDF or images to compress under target KB",
    hint: "Supported: PDF (single file) or JPG/PNG/WebP images",
    badge: "SIZE",
    actionLabel: "Compress & Download"
  }
};

const COMPRESSION_CONFIG = {
  none: { quality: 1.0, maxDimension: null, compressPdf: false, hint: "Original resolution & no re-encoding" },
  low: { quality: 0.82, maxDimension: 1920, compressPdf: true, hint: "Balanced quality (recommended)" },
  medium: { quality: 0.65, maxDimension: 1440, compressPdf: true, hint: "Noticeably smaller PDF file size" },
  high: { quality: 0.45, maxDimension: 1080, compressPdf: true, hint: "Smallest file size for email or uploads" },
  target: { quality: 0.7, maxDimension: 1600, compressPdf: true, hint: "Iteratively shrinks output under your KB cap" }
};

let currentMode = "image";
let selectedFiles = [];

function setStatus(message, type = "") {
  statusBox.textContent = message;
  statusBox.className = `status-box ${type}`.trim();
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getTargetBytes() {
  const kb = Math.max(5, Number(targetKbInput.value) || 30);
  return kb * 1024;
}

function syncTargetControls() {
  const isTarget = compressionSelect.value === "target" || currentMode === "compress";
  targetSizeControls.classList.toggle("hidden", !isTarget);
  if (currentMode === "compress" && compressionSelect.value !== "target") {
    compressionSelect.value = "target";
  }
  const cfg = COMPRESSION_CONFIG[compressionSelect.value] || COMPRESSION_CONFIG.low;
  compressionHint.textContent =
    compressionSelect.value === "target"
      ? `Target limit: under ${Math.max(5, Number(targetKbInput.value) || 30)} KB`
      : cfg.hint;
}

function updateModeUI() {
  const cfg = MODE_CONFIG[currentMode];
  fileInput.accept = cfg.accept;
  dropTitle.textContent = cfg.title;
  dropHint.textContent = cfg.hint;
  convertBtn.textContent = cfg.actionLabel;
  selectedFiles = [];
  fileInput.value = "";
  setStatus("");
  syncTargetControls();
  renderFiles();
}

function renderFiles() {
  fileListEl.innerHTML = "";
  const cfg = MODE_CONFIG[currentMode];

  selectedFiles.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "file-item";

    const meta = document.createElement("div");
    meta.className = "file-meta";

    if (file.type.startsWith("image/")) {
      const thumb = document.createElement("img");
      thumb.className = "file-thumb";
      thumb.src = URL.createObjectURL(file);
      thumb.alt = file.name;
      meta.appendChild(thumb);
    } else {
      const badge = document.createElement("div");
      badge.className = "file-thumb";
      badge.textContent = file.type === "application/pdf" ? "PDF" : cfg.badge;
      meta.appendChild(badge);
    }

    const info = document.createElement("div");
    info.style.minWidth = "0";

    const nameEl = document.createElement("div");
    nameEl.className = "file-name";
    nameEl.textContent = file.name;

    const sizeEl = document.createElement("div");
    sizeEl.className = "file-size";
    sizeEl.textContent = formatSize(file.size);

    info.append(nameEl, sizeEl);
    meta.appendChild(info);

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.type = "button";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      renderFiles();
    });

    item.append(meta, removeBtn);
    fileListEl.appendChild(item);
  });

  const hasFiles = selectedFiles.length > 0;
  clearBtn.disabled = !hasFiles;
  convertBtn.disabled = !hasFiles;
}

compressionSelect.addEventListener("change", syncTargetControls);
targetKbInput.addEventListener("input", syncTargetControls);

presetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    presetBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    targetKbInput.value = btn.dataset.kb;
    syncTargetControls();
  });
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    currentMode = tab.dataset.mode;
    updateModeUI();
  });
});

fileInput.addEventListener("change", (e) => {
  const incoming = Array.from(e.target.files || []);
  if (incoming.length > 0) {
    selectedFiles = [...selectedFiles, ...incoming];
    setStatus("");
    renderFiles();
  }
});

["dragenter", "dragover"].forEach((evtName) => {
  dropZone.addEventListener(evtName, (e) => {
    e.preventDefault();
    dropZone.classList.add("drag-over");
  });
});

["dragleave", "drop"].forEach((evtName) => {
  dropZone.addEventListener(evtName, (e) => {
    e.preventDefault();
    dropZone.classList.remove("drag-over");
  });
});

dropZone.addEventListener("drop", (e) => {
  const dropped = Array.from(e.dataTransfer?.files || []);
  if (dropped.length > 0) {
    selectedFiles = [...selectedFiles, ...dropped];
    setStatus("");
    renderFiles();
  }
});

clearBtn.addEventListener("click", () => {
  selectedFiles = [];
  fileInput.value = "";
  setStatus("");
  renderFiles();
});

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}

function renderToCanvas(source, maxDimension) {
  let w = source.width;
  let h = source.height;
  if (maxDimension && Math.max(w, h) > maxDimension) {
    const ratio = maxDimension / Math.max(w, h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return { canvas, width: w, height: h };
}

async function compressImageToTargetBytes(img, targetBytes) {
  const scales = [1600, 1280, 1024, 800, 640, 480, 360];
  let bestBlob = null;
  let bestDims = { width: img.width, height: img.height };

  for (const maxDim of scales) {
    const { canvas, width, height } = renderToCanvas(img, maxDim);
    let low = 0.12;
    let high = 0.9;

    for (let step = 0; step < 7; step++) {
      const mid = (low + high) / 2;
      const blob = await canvasToJpegBlob(canvas, mid);
      if (!blob) continue;

      bestBlob = blob;
      bestDims = { width, height };

      if (blob.size <= targetBytes) {
        low = mid;
      } else {
        high = mid;
      }
    }

    if (bestBlob && bestBlob.size <= targetBytes) {
      return { blob: bestBlob, width: bestDims.width, height: bestDims.height, metTarget: true };
    }
  }

  return { blob: bestBlob, width: bestDims.width, height: bestDims.height, metTarget: false };
}

function compressImageDataUrl(img, fileType, compressionCfg) {
  if (compressionCfg.quality >= 1 && !compressionCfg.maxDimension) {
    const format = fileType.includes("png") ? "PNG" : fileType.includes("webp") ? "WEBP" : "JPEG";
    return { dataUrl: img.src, format, width: img.width, height: img.height };
  }
  const { canvas, width, height } = renderToCanvas(img, compressionCfg.maxDimension);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", compressionCfg.quality),
    format: "JPEG",
    width,
    height
  };
}

function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function addWrappedTextToPdf(pdf, text, title = "") {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);

  if (title) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.text(title, margin, y);
    y += 24;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
  }

  const lines = pdf.splitTextToSize(text.trim() || "(Empty content)", maxWidth);
  const lineHeight = 16;

  for (const line of lines) {
    if (y + lineHeight > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
    pdf.text(line, margin, y);
    y += lineHeight;
  }
}

async function convertImagesToPdf(pdf, compressionCfg) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 24;
  const isTarget = compressionSelect.value === "target";
  const perImageBudget = isTarget ? Math.max(4096, Math.floor(getTargetBytes() / selectedFiles.length)) : null;

  for (let i = 0; i < selectedFiles.length; i++) {
    if (i > 0) pdf.addPage();
    const dataUrl = await readAsDataUrl(selectedFiles[i]);
    const img = await loadImageElement(dataUrl);

    let drawSourceUrl;
    let format = "JPEG";
    let srcW = img.width;
    let srcH = img.height;

    if (isTarget) {
      const fitted = await compressImageToTargetBytes(img, perImageBudget);
      drawSourceUrl = await blobToDataUrl(fitted.blob);
      srcW = fitted.width;
      srcH = fitted.height;
    } else {
      const processed = compressImageDataUrl(img, selectedFiles[i].type, compressionCfg);
      drawSourceUrl = processed.dataUrl;
      format = processed.format;
      srcW = processed.width;
      srcH = processed.height;
    }

    const scale = Math.min((pageWidth - margin * 2) / srcW, (pageHeight - margin * 2) / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    pdf.addImage(drawSourceUrl, format, x, y, drawW, drawH);
  }
}

async function convertDocxToPdf(pdf) {
  if (!window.mammoth) throw new Error("DOCX parser library failed to load.");
  for (let i = 0; i < selectedFiles.length; i++) {
    if (i > 0) pdf.addPage();
    const arrayBuffer = await readAsArrayBuffer(selectedFiles[i]);
    const result = await window.mammoth.extractRawText({ arrayBuffer });
    addWrappedTextToPdf(pdf, result.value, selectedFiles[i].name);
  }
}

async function convertTxtToPdf(pdf) {
  for (let i = 0; i < selectedFiles.length; i++) {
    if (i > 0) pdf.addPage();
    const text = await readAsText(selectedFiles[i]);
    addWrappedTextToPdf(pdf, text, selectedFiles[i].name);
  }
}

async function renderPdfPagesToImages(pdfFile, scaleFactor) {
  if (!window.pdfjsLib) throw new Error("PDF.js failed to load.");
  const data = await readAsArrayBuffer(pdfFile);
  const doc = await window.pdfjsLib.getDocument({ data }).promise;
  const pages = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: scaleFactor });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    pages.push({ canvas, width: canvas.width, height: canvas.height });
  }
  return pages;
}

async function handleCompressMode() {
  const targetBytes = getTargetBytes();
  const { jsPDF } = window.jspdf;

  if (selectedFiles.length === 1 && selectedFiles[0].type === "application/pdf") {
    const pdfFile = selectedFiles[0];
    const scales = [1.2, 0.9, 0.7, 0.55, 0.4];
    const qualities = [0.75, 0.55, 0.4, 0.28, 0.18];
    let bestBlob = null;
    let metTarget = false;

    for (const scale of scales) {
      const pages = await renderPdfPagesToImages(pdfFile, scale);
      for (const quality of qualities) {
        const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const margin = 16;

        for (let i = 0; i < pages.length; i++) {
          if (i > 0) pdf.addPage();
          const p = pages[i];
          const blob = await canvasToJpegBlob(p.canvas, quality);
          const dataUrl = await blobToDataUrl(blob);
          const ratio = Math.min((pageW - margin * 2) / p.width, (pageH - margin * 2) / p.height);
          const drawW = p.width * ratio;
          const drawH = p.height * ratio;
          pdf.addImage(dataUrl, "JPEG", (pageW - drawW) / 2, (pageH - drawH) / 2, drawW, drawH);
        }

        const outBlob = pdf.output("blob");
        bestBlob = outBlob;
        if (outBlob.size <= targetBytes) {
          metTarget = true;
          break;
        }
      }
      if (metTarget) break;
    }

    const pdfName = buildDownloadName([pdfFile], "compressed", "pdf");
    triggerDownload(bestBlob, pdfName);
    return {
      size: bestBlob.size,
      metTarget,
      label: `Compressed PDF (${formatSize(bestBlob.size)}) as ${pdfName}`
    };
  }

  let totalBytes = 0;
  let allMet = true;
  let lastName = "";

  for (const file of selectedFiles) {
    if (!file.type.startsWith("image/")) continue;
    const dataUrl = await readAsDataUrl(file);
    const img = await loadImageElement(dataUrl);
    const fitted = await compressImageToTargetBytes(img, targetBytes);
    totalBytes += fitted.blob.size;
    if (!fitted.metTarget) allMet = false;
    const imgName = buildDownloadName([file], "compressed", "jpg");
    lastName = imgName;
    triggerDownload(fitted.blob, imgName);
  }

  return {
    size: totalBytes,
    metTarget: allMet,
    label: `Compressed image(s) (${formatSize(totalBytes)} total) — ${lastName}`
  };
}

convertBtn.addEventListener("click", async () => {
  if (selectedFiles.length === 0) return;

  convertBtn.disabled = true;
  clearBtn.disabled = true;
  setStatus("Processing and optimizing size, please wait...");

  try {
    if (currentMode === "compress") {
      const res = await handleCompressMode();
      const targetKb = Math.max(5, Number(targetKbInput.value) || 30);
      setStatus(
        res.metTarget
          ? `${res.label} — under ${targetKb} KB target! Download started.`
          : `${res.label} — lowest achievable quality was still above ${targetKb} KB. Download started.`,
        res.metTarget ? "success" : ""
      );
      return;
    }

    const compressionCfg = COMPRESSION_CONFIG[compressionSelect.value] || COMPRESSION_CONFIG.low;
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      unit: "pt",
      format: "a4",
      compress: compressionCfg.compressPdf
    });

    let filename = buildDownloadName(selectedFiles, "converted", "pdf");

    if (currentMode === "image") {
      await convertImagesToPdf(pdf, compressionCfg);
      filename = buildDownloadName(selectedFiles, "images", "pdf");
    } else if (currentMode === "docx") {
      await convertDocxToPdf(pdf);
      filename = buildDownloadName(selectedFiles, "word", "pdf");
    } else if (currentMode === "txt") {
      await convertTxtToPdf(pdf);
      filename = buildDownloadName(selectedFiles, "text", "pdf");
    }

    pdf.save(filename);
    const pdfBlob = pdf.output("blob");
    setStatus(`Saved ${filename} (${formatSize(pdfBlob.size)}) — download started!`, "success");
  } catch (err) {
    console.error(err);
    setStatus(err.message || "An error occurred during processing.", "error");
  } finally {
    clearBtn.disabled = selectedFiles.length === 0;
    convertBtn.disabled = selectedFiles.length === 0;
  }
});

syncTargetControls();
updateModeUI();