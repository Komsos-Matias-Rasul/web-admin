"use client"

import { memo, useEffect, useRef } from "react"
import EditorJS from "@editorjs/editorjs"
import { PLUGINS } from "./EditorPlugins"
import { normalizeEditorData, normalizeNonBreakingSpaces } from "@/helpers/text"

const NBSP_PATTERN = /&(amp;)*nbsp;|&#160;|&#x0*a0;|[\u00A0\u202F\u2007\u200B-\u200D\uFEFF]/i

function cleanDomTextNodes(rootEl) {
  if (!rootEl || typeof document === "undefined") return
  const selection = typeof window !== "undefined" ? window.getSelection() : null
  const anchorNode = selection?.anchorNode || null
  const anchorOffset = selection?.anchorOffset ?? 0
  const focusNode = selection?.focusNode || null
  const focusOffset = selection?.focusOffset ?? 0

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT)
  let mutatedSelection = false
  let node = walker.nextNode()
  while (node) {
    const val = node.nodeValue
    if (val && /[\u00A0\u202F\u2007]/.test(val)) {
      const replaced = val.replace(/[\u00A0\u202F\u2007]/g, " ")
      if (replaced !== val) {
        if (node === anchorNode || node === focusNode) {
          mutatedSelection = true
        }
        node.nodeValue = replaced
      }
    }
    node = walker.nextNode()
  }

  if (mutatedSelection && selection) {
    try {
      const range = document.createRange()
      const safeAnchorOffset = Math.min(anchorOffset, anchorNode?.nodeValue?.length ?? 0)
      const safeFocusOffset = Math.min(focusOffset, focusNode?.nodeValue?.length ?? 0)
      if (anchorNode && focusNode) {
        range.setStart(anchorNode, safeAnchorOffset)
        range.setEnd(focusNode, safeFocusOffset)
        selection.removeAllRanges()
        selection.addRange(range)
      }
    } catch {
      // Ignore selection restoration edge cases
    }
  }
}

const Editor = ({ data, onContentChange, editorBlock, editorInstanceRef }) => {
  const ref = useRef(null)
  const holderRef = useRef(null)

  useEffect(() => {
    let isCancelled = false
    const holderEl = holderRef.current

    const handlePasteCapture = (e) => {
      if (e.__normalizedPaste) return
      const cb = e.clipboardData
      if (!cb || (cb.files && cb.files.length > 0)) return

      const plain = cb.getData("text/plain") || ""
      const html = cb.getData("text/html") || ""
      if (!NBSP_PATTERN.test(plain) && !NBSP_PATTERN.test(html)) return

      try {
        const dt = new DataTransfer()
        if (plain) dt.setData("text/plain", normalizeNonBreakingSpaces(plain))
        if (html) dt.setData("text/html", normalizeNonBreakingSpaces(html))
        const syntheticPaste = new ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: dt,
        })
        syntheticPaste.__normalizedPaste = true
        e.preventDefault()
        e.stopImmediatePropagation()
        e.target.dispatchEvent(syntheticPaste)
      } catch {
        // Fallback handled by post-paste DOM text node cleanup
      }

      requestAnimationFrame(() => cleanDomTextNodes(holderEl))
    }

    const handlePostPasteOrDrop = () => {
      requestAnimationFrame(() => cleanDomTextNodes(holderEl))
    }

    if (holderEl) {
      holderEl.addEventListener("paste", handlePasteCapture, true)
      holderEl.addEventListener("paste", handlePostPasteOrDrop, false)
      holderEl.addEventListener("drop", handlePostPasteOrDrop, false)
    }

    if (!ref.current) {
      const normalizedInitialData = normalizeEditorData(data)
      const editor = new EditorJS({
        holder: editorBlock,
        data: normalizedInitialData,
        tools: PLUGINS,
        placeholder: 'Start writing your article here...',
        autofocus: true,
        async onChange(api) {
          if (isCancelled) return
          const savedData = await api.saver.save()
          onContentChange(normalizeEditorData(savedData))
        },
        logLevel: 'WARNING',
      })
      ref.current = editor
      if (editorInstanceRef) {
        editorInstanceRef.current = editor
      }
      editor.isReady
        .then(() => {
          if (!isCancelled) cleanDomTextNodes(holderEl)
        })
        .catch(() => {})
    }
    return () => {
      isCancelled = true
      if (holderEl) {
        holderEl.removeEventListener("paste", handlePasteCapture, true)
        holderEl.removeEventListener("paste", handlePostPasteOrDrop, false)
        holderEl.removeEventListener("drop", handlePostPasteOrDrop, false)
      }
      const instance = ref.current
      ref.current = null
      if (editorInstanceRef) {
        editorInstanceRef.current = null
      }
      if (instance && instance.isReady) {
        instance.isReady
          .then(() => {
            if (typeof instance.destroy === "function") {
              instance.destroy()
            }
          })
          .catch(() => {})
      } else if (instance && typeof instance.destroy === "function") {
        instance.destroy()
      }
    }
  }, [])
  return (
    <div id={editorBlock} ref={holderRef} className="editor-typo min-w-full"/>
  )
}

export default memo(Editor)