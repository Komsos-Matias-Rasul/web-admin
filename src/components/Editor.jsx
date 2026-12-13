"use client"

import { memo, useEffect, useRef } from "react"
import EditorJS from "@editorjs/editorjs"
import { PLUGINS } from "./EditorPlugins"



const Editor = ({ data, onContentChange, editorBlock, editorInstanceRef }) => {
  const ref = useRef(null)

  useEffect(() => {
    let isCancelled = false
    if (!ref.current) {
      const editor = new EditorJS({
        holder: editorBlock,
        data: data && Array.isArray(data.blocks) ? data : { blocks: [] },
        tools: PLUGINS,
        placeholder: 'Start writing your article here...',
        autofocus: true,
        async onChange(api) {
          if (isCancelled) return
          const savedData = await api.saver.save()
          onContentChange(savedData)
        },
        logLevel: 'WARNING',
      })
      ref.current = editor
      if (editorInstanceRef) {
        editorInstanceRef.current = editor
      }
    }
    return () => {
      isCancelled = true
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
    <div id={editorBlock} className="editor-typo min-w-full"/>
  )
}

export default memo(Editor)