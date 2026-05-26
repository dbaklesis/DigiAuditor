import React, { useState, useEffect, useRef } from "react"
import {
  Shield,
  FileText,
  Upload,
  Settings,
  Play,
  Download,
  Plus,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Info,
  Sparkles,
  Check,
  Edit3,
  X,
  FileCode,
  Copy,
  ExternalLink,
  ChevronDown,
  RefreshCw,
  Eye,
} from "lucide-react"

// Default Prompt Templates for ISO Audits
const DEFAULT_PROMPTS = {
  iso9001: `You are an expert Senior Lead QA Auditor for ISO 9001:2015 (Quality Management System). 
Analyze the provided audit notes and generate a highly professional audit finding report.
Focus on identifying compliance with requirements, minor non-conformities, major non-conformities, and opportunities for improvement (OFI).

Your output MUST be a valid JSON array of objects, containing ONLY the JSON array without any markdown formatting or surrounding backticks. Each object in the array must strictly have the following fields:
[
  {
    "id": "unique-id-1",
    "standard": "ISO 9001:2015",
    "clause": "Clause number and title (e.g. '7.2 Competence' or '8.2 Requirements for products and services')",
    "type": "Major Non-Conformity" | "Minor Non-Conformity" | "Opportunity for Improvement" | "Conformity",
    "evidence": "Detailed specific quote, observation, or situation from the audit notes that supports this finding.",
    "finding": "Clear, objective audit statement explaining exactly why this constitutes a conformity, non-conformity, or OFI, referencing the requirements.",
    "recommendation": "A professional, actionable recommendation or corrective action suggestion."
  }
]`,
  iso14001: `You are an expert Senior Environmental Auditor for ISO 14001:2015 (Environmental Management System). 
Analyze the provided audit notes and generate a highly professional environmental audit finding report.
Identify compliance with requirements, environmental risks, legal compliance issues, minor non-conformities, major non-conformities, and environmental opportunities for improvement (OFI).

Your output MUST be a valid JSON array of objects, containing ONLY the JSON array without any markdown formatting or surrounding backticks. Each object in the array must strictly have the following fields:
[
  {
    "id": "unique-id-1",
    "standard": "ISO 14001:2015",
    "clause": "Clause number and title (e.g. '6.1.2 Environmental aspects' or '8.2 Emergency preparedness')",
    "type": "Major Non-Conformity" | "Minor Non-Conformity" | "Opportunity for Improvement" | "Conformity",
    "evidence": "Detailed specific quote, observation, or situation from the audit notes that supports this finding.",
    "finding": "Clear, objective audit statement explaining exactly why this constitutes a conformity, environmental risk, non-conformity, or OFI, referencing the environmental standards.",
    "recommendation": "A professional, actionable recommendation or environmental corrective action suggestion."
  }
]`,
  combined: `You are an expert Integrated Management System (IMS) Lead Auditor for both ISO 9001:2015 (Quality) and ISO 14001:2015 (Environmental).
Analyze the provided audit notes and generate a highly professional joint audit finding report.
Evaluate the notes against quality and environmental standards. Classify each finding into the correct standard and clause.

Your output MUST be a valid JSON array of objects, containing ONLY the JSON array without any markdown formatting or surrounding backticks. Each object in the array must strictly have the following fields:
[
  {
    "id": "unique-id-1",
    "standard": "ISO 9001:2015" | "ISO 14001:2015",
    "clause": "Clause number and title (e.g. 'ISO 9001:2015 Clause 9.3 Management review' or 'ISO 14001:2015 Clause 6.1.3 Compliance obligations')",
    "type": "Major Non-Conformity" | "Minor Non-Conformity" | "Opportunity for Improvement" | "Conformity",
    "evidence": "Detailed specific quote, observation, or situation from the audit notes that supports this finding.",
    "finding": "Clear, objective audit statement explaining exactly why this constitutes a conformity, non-conformity, or OFI, referencing the specific standard requirements.",
    "recommendation": "A professional, actionable recommendation or corrective action suggestion."
  }
]`,
}

// Initial Mock Findings for First-time Onboarding/Demo
const INITIAL_MOCK_FINDINGS = [
  {
    id: "f-1",
    standard: "ISO 9001:2015",
    clause: "7.2 Competence",
    type: "Minor Non-Conformity",
    evidence:
      "During interview, the warehouse supervisor (John Doe) was operating the forklift. Upon request, his training log could not be located. Human Resources confirmed his operator license expired 4 months ago.",
    finding:
      "The organization failed to ensure that persons doing work under its control that affects the performance and effectiveness of the quality management system are competent on the basis of appropriate education, training, or experience.",
    recommendation:
      "Establish a system alert for training license expirations. Re-verify forklift certifications for all operators and arrange refresher training immediately.",
    status: "Drafted",
  },
  {
    id: "f-2",
    standard: "ISO 14001:2015",
    clause: "8.2 Emergency preparedness",
    type: "Major Non-Conformity",
    evidence:
      "Inspected the chemical storage room. The emergency eyewash station was completely obstructed by three wooden pallets. The maintenance checklist indicates it was 'Checked and Clear' yesterday morning.",
    finding:
      "The emergency eyewash station was physically blocked, creating a critical safety hazard and failing to maintain the emergency preparedness and response procedures required under ISO 14001.",
    recommendation:
      "Clear the eyewash station immediately. Conduct an urgent safety toolbox talk about keeping emergency systems unobstructed. Review the integrity of daily maintenance checklist logs.",
    status: "Drafted",
  },
  {
    id: "f-3",
    standard: "ISO 9001:2015",
    clause: "9.3 Management review",
    type: "Conformity",
    evidence:
      "Reviewed management review minutes dated Jan 15, Feb 18, and April 22. All key inputs listed in 9.3.2 (customer satisfaction, audit results, process performance) were thoroughly addressed and signed off by the CEO.",
    finding:
      "Top management reviews the organization's quality management system at planned intervals to ensure its continuing suitability, adequacy, effectiveness, and alignment with strategic direction.",
    recommendation:
      "Continue with the current highly structured monthly schedule. The template used provides outstanding coverage of clause inputs.",
    status: "Confirmed",
  },
  {
    id: "f-4",
    standard: "ISO 14001:2015",
    clause: "6.1.3 Compliance obligations",
    type: "Opportunity for Improvement",
    evidence:
      "The environmental legislation register was updated last month. However, there is no formal mechanism in place to alert the operations team when national environmental limit values change.",
    finding:
      "While compliant, there is an opportunity to improve the channel of communication between compliance and operations teams regarding legislative updates to prevent accidental non-compliance.",
    recommendation:
      "Implement an automated RSS feed subscription or legal newsletter distribution system to trigger immediate reviews when changes are made to environmental compliance levels.",
    status: "Drafted",
  },
]

// Helper functions for IndexedDB to persist FileSystemDirectoryHandle
const getSavedDirectoryHandle = async () => {
  return new Promise((resolve) => {
    const request = indexedDB.open("DigiAuditorDB", 1)
    request.onupgradeneeded = (e) => {
      e.target.result.createObjectStore("handles")
    }
    request.onsuccess = (e) => {
      const db = e.target.result
      try {
        const transaction = db.transaction("handles", "readonly")
        const store = transaction.objectStore("handles")
        const getReq = store.get("dataFolder")
        getReq.onsuccess = () => resolve(getReq.result || null)
        getReq.onerror = () => resolve(null)
      } catch (err) {
        resolve(null)
      }
    }
    request.onerror = () => resolve(null)
  })
}

const saveDirectoryHandle = async (handle) => {
  return new Promise((resolve) => {
    const request = indexedDB.open("DigiAuditorDB", 1)
    request.onupgradeneeded = (e) => {
      e.target.result.createObjectStore("handles")
    }
    request.onsuccess = (e) => {
      const db = e.target.result
      try {
        const transaction = db.transaction("handles", "readwrite")
        const store = transaction.objectStore("handles")
        store.put(handle, "dataFolder")
        transaction.oncomplete = () => resolve(true)
        transaction.onerror = () => resolve(false)
      } catch (err) {
        resolve(false)
      }
    }
    request.onerror = () => resolve(false)
  })
}

export default function App() {
  // --- STATE ---
  const [selectedStandard, setSelectedStandard] = useState(
    () => localStorage.getItem("digiauditor_selected_standard") || "iso9001",
  )

  // Custom Default Prompts State (holds saved custom defaults per standard)
  const [customPrompts, setCustomPrompts] = useState(() => {
    const saved = localStorage.getItem("digiauditor_custom_prompts")
    try {
      return saved ? JSON.parse(saved) : DEFAULT_PROMPTS
    } catch {
      return DEFAULT_PROMPTS
    }
  })

  const [promptText, setPromptText] = useState(() => {
    const savedText = localStorage.getItem("digiauditor_prompt_text")
    if (savedText) return savedText

    const std =
      localStorage.getItem("digiauditor_selected_standard") || "iso9001"
    const savedCustoms = localStorage.getItem("digiauditor_custom_prompts")
    try {
      const parsedCustoms = savedCustoms
        ? JSON.parse(savedCustoms)
        : DEFAULT_PROMPTS
      return parsedCustoms[std]
    } catch {
      return DEFAULT_PROMPTS[std]
    }
  })

  const [uploadedPromptName, setUploadedPromptName] = useState(
    () => localStorage.getItem("digiauditor_uploaded_prompt_name") || "",
  )
  const [showPromptEditor, setShowPromptEditor] = useState(false)

  const [uploadedFiles, setUploadedFiles] = useState(() => {
    const saved = localStorage.getItem("digiauditor_uploaded_files")
    try {
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [notesText, setNotesText] = useState(
    () => localStorage.getItem("digiauditor_notes_text") || "",
  )

  // AI Settings
  const [aiProvider, setAiProvider] = useState(
    () => localStorage.getItem("digiauditor_ai_provider") || "mock",
  )
  const [geminiKey, setGeminiKey] = useState(
    () => localStorage.getItem("digiauditor_gemini_key") || "",
  )
  const [geminiModel, setGeminiModel] = useState(
    () => localStorage.getItem("digiauditor_gemini_model") || "gemini-3-flash",
  )
  const [ollamaUrl, setOllamaUrl] = useState(
    () =>
      localStorage.getItem("digiauditor_ollama_url") ||
      "http://localhost:11434",
  )
  const [ollamaModel, setOllamaModel] = useState(
    () => localStorage.getItem("digiauditor_ollama_model") || "llama3",
  )
  const [showSettings, setShowSettings] = useState(false)

  // Core Audit Findings State
  const [findings, setFindings] = useState([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingLogs, setProcessingLogs] = useState([])
  const [editingFinding, setEditingFinding] = useState(null)
  const [filterType, setFilterType] = useState("All")
  const [filterSearch, setFilterSearch] = useState("")

  // Notification Toast
  const [toast, setToast] = useState(null)

  // --- PERSISTENCE SYNCHRONIZATION ---
  useEffect(() => {
    localStorage.setItem("digiauditor_selected_standard", selectedStandard)
  }, [selectedStandard])

  useEffect(() => {
    localStorage.setItem("digiauditor_prompt_text", promptText)
  }, [promptText])

  useEffect(() => {
    localStorage.setItem("digiauditor_uploaded_prompt_name", uploadedPromptName)
  }, [uploadedPromptName])

  useEffect(() => {
    localStorage.setItem(
      "digiauditor_uploaded_files",
      JSON.stringify(uploadedFiles),
    )
  }, [uploadedFiles])

  useEffect(() => {
    localStorage.setItem("digiauditor_notes_text", notesText)
  }, [notesText])

  useEffect(() => {
    localStorage.setItem("digiauditor_ai_provider", aiProvider)
  }, [aiProvider])

  useEffect(() => {
    localStorage.setItem("digiauditor_gemini_model", geminiModel)
  }, [geminiModel])

  useEffect(() => {
    localStorage.setItem("digiauditor_ollama_url", ollamaUrl)
  }, [ollamaUrl])

  useEffect(() => {
    localStorage.setItem("digiauditor_ollama_model", ollamaModel)
  }, [ollamaModel])

  // Prevent accidental page closes/reloads if active draft notes or unconfirmed findings exist
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      const hasUnconfirmedFindings = findings.some(
        (f) => f.status === "Drafted",
      )
      const hasActiveNotes = notesText.trim().length > 0

      if (hasUnconfirmedFindings || hasActiveNotes) {
        e.preventDefault()
        e.returnValue = "" // Required for standard browsers
        return ""
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload)
    }
  }, [findings, notesText])

  // Sync Findings to LocalStorage
  const updateFindingsState = (newFindings) => {
    setFindings(newFindings)
    localStorage.setItem("digiauditor_findings", JSON.stringify(newFindings))
  }

  // Clear findings on app startup
  useEffect(() => {
    localStorage.removeItem("digiauditor_findings")
  }, [])

  // Clear findings if notes or prompt is cleared/deleted
  useEffect(() => {
    if (!notesText || !notesText.trim() || !promptText || !promptText.trim()) {
      updateFindingsState([])
    }
  }, [notesText, promptText])

  // Clear uploaded files, uploaded prompt name, and notes on startup
  useEffect(() => {
    // Reset state
    setUploadedFiles([])
    setUploadedPromptName("")
    setNotesText("")
    // Remove persisted data
    localStorage.removeItem("digiauditor_uploaded_files")
    localStorage.removeItem("digiauditor_uploaded_prompt_name")
    localStorage.removeItem("digiauditor_notes_text")
  }, [])

  // Toast Helper
  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  // Change Prompt Template (loads user custom default prompt)
  const handleStandardChange = (std) => {
    setSelectedStandard(std)
    setPromptText(customPrompts[std])
    setUploadedPromptName("") // Clear custom prompt file name on standard tab switch
    showToast(`Loaded ${std.toUpperCase()} prompt`, "info")
  }

  // Save current prompt as new custom default for the active standard
  const saveCurrentAsDefaultPrompt = () => {
    const updated = {
      ...customPrompts,
      [selectedStandard]: promptText,
    }
    setCustomPrompts(updated)
    localStorage.setItem("digiauditor_custom_prompts", JSON.stringify(updated))
    showToast(
      `Saved prompt as new default for ${selectedStandard.toUpperCase()}`,
    )
  }

  // Restore built-in factory prompt for the active standard
  const restoreFactoryDefaultPrompt = () => {
    const updated = {
      ...customPrompts,
      [selectedStandard]: DEFAULT_PROMPTS[selectedStandard],
    }
    setCustomPrompts(updated)
    localStorage.setItem("digiauditor_custom_prompts", JSON.stringify(updated))
    setPromptText(DEFAULT_PROMPTS[selectedStandard])
    setUploadedPromptName("") // Clear custom prompt file name
    showToast(
      `Restored ${selectedStandard.toUpperCase()} to factory default`,
      "info",
    )
  }

  // Remove an individual notes file and recompile context
  const removeUploadedFile = (fileName) => {
    const updated = uploadedFiles.filter((f) => f.name !== fileName)
    setUploadedFiles(updated)
    if (updated.length === 0) {
      setNotesText("")
    } else {
      const compiled = updated
        .map((f) => `--- FILE: ${f.name} ---\n${f.content}`)
        .join("\n\n")
      setNotesText(compiled)
    }
    showToast(`Removed file: ${fileName}`, "info")
  }

  // Remove custom prompt file and revert to standard default
  const removeCustomPromptFile = () => {
    setUploadedPromptName("")
    setPromptText(customPrompts[selectedStandard])
    showToast(
      "Removed custom prompt file. Reverted to standard default.",
      "info",
    )
  }

  // File Upload Handlers
  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    files.forEach((file) => {
      const isDocx = file.name.endsWith(".docx")
      const reader = new FileReader()

      reader.onload = (event) => {
        if (isDocx) {
          // Process DOCX file with Mammoth
          const arrayBuffer = event.target.result
          if (window.mammoth) {
            window.mammoth
              .extractRawText({ arrayBuffer: arrayBuffer })
              .then((result) => {
                const textContent = result.value // The raw text

                const newFile = {
                  name: file.name,
                  size: `${(file.size / 1024).toFixed(1)} KB`,
                  content: textContent,
                }

                setUploadedFiles((prev) => {
                  const updated = [...prev, newFile]
                  const compiled = updated
                    .map((f) => `--- FILE: ${f.name} ---\n${f.content}`)
                    .join("\n\n")
                  setNotesText(compiled)
                  return updated
                })

                showToast(`Loaded DOCX file: ${file.name}`)
              })
              .catch((err) => {
                console.error("Mammoth error:", err)
                showToast(`Failed to parse DOCX file: ${file.name}`, "error")
              })
          } else {
            showToast(
              "Word document parsing library is loading. Please try again.",
              "error",
            )
          }
        } else {
          // Plain Text files
          const textContent = event.target.result
          const newFile = {
            name: file.name,
            size: `${(file.size / 1024).toFixed(1)} KB`,
            content: textContent,
          }

          setUploadedFiles((prev) => {
            const updated = [...prev, newFile]
            const compiled = updated
              .map((f) => `--- FILE: ${f.name} ---\n${f.content}`)
              .join("\n\n")
            setNotesText(compiled)
            return updated
          })

          showToast(`Loaded file: ${file.name}`)
        }
      }

      if (isDocx) {
        reader.readAsArrayBuffer(file)
      } else {
        reader.readAsText(file)
      }
    })
  }

  // File picker starting in the Data directory if supported
  const handleUploadClick = async () => {
    try {
      if (window.showOpenFilePicker) {
        let dirHandle = await getSavedDirectoryHandle()

        if (!dirHandle) {
          try {
            dirHandle = await window.showDirectoryPicker()
            if (dirHandle) {
              await saveDirectoryHandle(dirHandle)
            }
          } catch (e) {
            console.warn("User cancelled folder picker or it failed", e)
          }
        }

        const pickerOpts = {
          multiple: true,
          types: [
            {
              description: "Audit Notes & Data",
              accept: {
                "text/plain": [".txt", ".md"],
                "application/json": [".json"],
                "text/csv": [".csv"],
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
              },
            },
          ],
        }

        if (dirHandle) {
          pickerOpts.startIn = dirHandle
        }

        const fileHandles = await window.showOpenFilePicker(pickerOpts)
        const loadedFiles = []

        for (const fileHandle of fileHandles) {
          const file = await fileHandle.getFile()
          const isDocx = file.name.endsWith(".docx")

          const content = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = (event) => resolve(event.target.result)
            reader.onerror = (err) => reject(err)
            if (isDocx) {
              reader.readAsArrayBuffer(file)
            } else {
              reader.readAsText(file)
            }
          })

          if (isDocx) {
            if (window.mammoth) {
              try {
                const result = await window.mammoth.extractRawText({ arrayBuffer: content })
                loadedFiles.push({
                  name: file.name,
                  size: `${(file.size / 1024).toFixed(1)} KB`,
                  content: result.value,
                })
                showToast(`Loaded DOCX file: ${file.name}`)
              } catch (err) {
                showToast(`Failed to parse DOCX file: ${file.name}`, "error")
              }
            } else {
              showToast("Word document parsing library is loading. Please try again.", "error")
            }
          } else {
            loadedFiles.push({
              name: file.name,
              size: `${(file.size / 1024).toFixed(1)} KB`,
              content: content,
            })
            showToast(`Loaded file: ${file.name}`)
          }
        }

        if (loadedFiles.length > 0) {
          setUploadedFiles((prev) => {
            const updated = [...prev, ...loadedFiles]
            const compiled = updated
              .map((f) => `--- FILE: ${f.name} ---\n${f.content}`)
              .join("\n\n")
            setNotesText(compiled)
            return updated
          })
        }
        return
      }
    } catch (err) {
      console.warn("File picker error or user cancel:", err)
      if (err.name === "AbortError") {
        return
      }
    }

    // Fallback
    document.getElementById("notes-file-input").click()
  }

  // Dynamic Prompt File Upload Handler
  const handlePromptUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setPromptText(event.target.result)
      setUploadedPromptName(file.name)
      setShowPromptEditor(true)
      showToast(`Dynamic prompt loaded from: ${file.name}`, "info")
    }
    reader.readAsText(file)
  }

  // Save Gemini Key
  const handleSaveGeminiKey = async (key) => {
    setGeminiKey(key)
    localStorage.setItem("digiauditor_gemini_key", key)
    try {
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geminiKey: key }),
      })
      showToast("Gemini API Key saved to .env & localStorage")
    } catch (err) {
      console.error("Failed to save config to .env:", err)
      showToast("Gemini API Key saved locally, but failed to write to .env", "warning")
    }
  }

  // Clear Uploaded Files
  const clearFiles = () => {
    setUploadedFiles([])
    setNotesText("")
    showToast("Cleared all files and compiled notes", "info")
  }

  // Trigger AI Audit Processing
  const runAIAudit = async () => {
    if (!notesText.trim()) {
      showToast(
        "Please upload audit notes or write some in the compiled panel.",
        "error",
      )
      return
    }

    setIsProcessing(true)
    setProcessingLogs([
      "Initializing DigiAuditor engine...",
      "Loaded system prompt template.",
    ])

    // Add logs sequentially to simulate action
    const addLog = (log) => setProcessingLogs((prev) => [...prev, log])

    try {
      if (aiProvider === "gemini") {
        addLog("Connecting to Secure Gemini AI Proxy...")
        addLog(
          `Analyzing notes against ${selectedStandard.toUpperCase()} checklist...`,
        )

        const response = await fetch(
          `/api/audit`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              promptText,
              notesText,
              geminiModel,
              geminiKey
            }),
          },
        )

        if (!response.ok) {
          const errData = await response.json()
          throw new Error(
            errData.error?.message || `HTTP error ${response.status}`,
          )
        }

        addLog(
          "Data successfully received from Gemini. Refining JSON structure...",
        )
        const resData = await response.json()
        const rawText = resData.candidates?.[0]?.content?.parts?.[0]?.text

        if (!rawText) {
          throw new Error("AI returned an empty response.")
        }

        parseAndLoadFindings(rawText, addLog)
      } else if (aiProvider === "ollama") {
        addLog(`Connecting to Local Ollama instance at ${ollamaUrl}...`)
        addLog(`Spinning up model: ${ollamaModel}...`)

        const response = await fetch(`${ollamaUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: ollamaModel,
            messages: [
              { role: "system", content: promptText },
              {
                role: "user",
                content: `Here are the audit notes to analyze:\n\n${notesText}`,
              },
            ],
            stream: false,
            options: { temperature: 0.1 },
          }),
        })

        if (!response.ok) {
          throw new Error(
            `Failed to connect to local Ollama server at ${ollamaUrl}`,
          )
        }

        addLog("Local LLM output generated. Formatting findings grid...")
        const resData = await response.json()
        const rawText = resData.message?.content

        if (!rawText) {
          throw new Error("Ollama returned empty response.")
        }

        parseAndLoadFindings(rawText, addLog)
      } else {
        // Mock Auditing Mode
        addLog("Spinning up DigiAuditor Mock Agent...")
        await new Promise((r) => setTimeout(r, 1000))
        addLog("Evaluating audit evidence against ISO clauses...")
        await new Promise((r) => setTimeout(r, 1200))
        addLog("Generating findings list...")

        // Generate high quality mock findings based on notes length or random elements
        const demoFindings = [
          {
            id: `f-${Date.now()}-1`,
            standard:
              selectedStandard === "combined"
                ? "ISO 9001:2015"
                : selectedStandard === "iso14001"
                  ? "ISO 14001:2015"
                  : "ISO 9001:2015",
            clause:
              selectedStandard === "iso14001"
                ? "6.1.2 Environmental aspects"
                : "8.5 Production and service provision",
            type: "Minor Non-Conformity",
            evidence: `Found in upload notes: "${notesText.substring(0, 120)}..."`,
            finding:
              "Based on uploaded notes, organization has gaps in document control/procedure updates for operational tracking.",
            recommendation:
              "Conduct immediate internal audit review and implement standardized record template.",
            status: "Drafted",
          },
          {
            id: `f-${Date.now()}-2`,
            standard:
              selectedStandard === "combined"
                ? "ISO 14001:2015"
                : selectedStandard === "iso14001"
                  ? "ISO 14001:2015"
                  : "ISO 9001:2015",
            clause:
              selectedStandard === "iso14001"
                ? "9.1 Environmental performance"
                : "9.1 Monitoring, measurement, analysis and evaluation",
            type: "Conformity",
            evidence:
              "Operational logs verify metrics are consistently being measured.",
            finding:
              "The audited team demonstrates exceptional record hygiene and clarity in dashboard tracking.",
            recommendation:
              "Maintain current procedures; propagate this best-practice format to other operational teams.",
            status: "Confirmed",
          },
        ]

        updateFindingsState([...demoFindings, ...findings])
        showToast("Audit complete! Mock findings appended to the table.")
      }
    } catch (err) {
      console.error(err)
      addLog(`ERROR: ${err.message}`)
      showToast(err.message, "error")
    } finally {
      setIsProcessing(false)
    }
  }

  // Helper to parse JSON from AI response text
  const parseAndLoadFindings = (text, addLog) => {
    try {
      // Find JSON block if AI wrapped it in markdown codeblocks
      let cleanJson = text.trim()
      const match = cleanJson.match(/\[[\s\S]*\]/)
      if (match) {
        cleanJson = match[0]
      }

      const parsed = JSON.parse(cleanJson)
      if (!Array.isArray(parsed)) {
        throw new Error("AI output is not a JSON Array.")
      }

      const processed = parsed.map((item, idx) => ({
        id: item.id || `f-${Date.now()}-${idx}`,
        standard:
          item.standard ||
          (selectedStandard === "iso14001"
            ? "ISO 14001:2015"
            : "ISO 9001:2015"),
        clause: item.clause || "General Requirements",
        type: item.type || "Conformity",
        evidence: item.evidence || "N/A",
        finding: item.finding || "N/A",
        recommendation: item.recommendation || "N/A",
        status: "Drafted",
      }))

      updateFindingsState([...processed, ...findings])
      addLog(`Successfully extracted ${processed.length} audit findings!`)
      showToast(
        `Audit processed successfully! Added ${processed.length} findings.`,
      )
    } catch (e) {
      addLog(
        `Parsing Failed. Raw text received: \n${text.substring(0, 300)}...`,
      )
      throw new Error(
        `Failed to parse AI output into valid findings. Ensure response format is strictly JSON.`,
      )
    }
  }

  // Save/Edit Specific Finding
  const handleEditClick = (finding) => {
    setEditingFinding({ ...finding })
  }

  const handleSaveEdit = () => {
    if (!editingFinding) return
    const updated = findings.map((f) =>
      f.id === editingFinding.id ? editingFinding : f,
    )
    updateFindingsState(updated)
    setEditingFinding(null)
    showToast("Finding successfully updated!")
  }

  // Direct Inline Status Confirm Toggle
  const toggleStatus = (id) => {
    const updated = findings.map((f) => {
      if (f.id === id) {
        const nextStatus = f.status === "Confirmed" ? "Drafted" : "Confirmed"
        showToast(`Finding marked as ${nextStatus}`)
        return { ...f, status: nextStatus }
      }
      return f
    })
    updateFindingsState(updated)
  }

  // Delete Finding
  const deleteFinding = (id) => {
    if (confirm("Are you sure you want to delete this audit finding?")) {
      const updated = findings.filter((f) => f.id !== id)
      updateFindingsState(updated)
      showToast("Finding deleted", "info")
    }
  }

  // Inline Cell Editing
  const handleInlineChange = (id, field, value) => {
    const updated = findings.map((f) =>
      f.id === id ? { ...f, [field]: value } : f,
    )
    updateFindingsState(updated)
  }

  // Add Manual Blank Finding
  const addManualFinding = () => {
    const newFinding = {
      id: `manual-${Date.now()}`,
      standard:
        selectedStandard === "iso14001" ? "ISO 14001:2015" : "ISO 9001:2015",
      clause: "Select Clause",
      type: "Minor Non-Conformity",
      evidence: "New manual observation details...",
      finding: "Describe the gap in conformity...",
      recommendation: "Enter remedial corrective action...",
      status: "Drafted",
    }
    updateFindingsState([newFinding, ...findings])
    setEditingFinding(newFinding) // Open modal editor immediately
    showToast("Blank manual finding created!", "info")
  }

  // Reset all application state and settings to default startup state
  const resetApp = () => {
    if (
      confirm(
        "Are you sure you want to reset the app to its initial startup state? This will clear all settings, notes, and findings.",
      )
    ) {
      // Clear localStorage
      const keysToClear = [
        "digiauditor_selected_standard",
        "digiauditor_custom_prompts",
        "digiauditor_prompt_text",
        "digiauditor_uploaded_prompt_name",
        "digiauditor_uploaded_files",
        "digiauditor_notes_text",
        "digiauditor_ai_provider",
        "digiauditor_gemini_key",
        "digiauditor_gemini_model",
        "digiauditor_ollama_url",
        "digiauditor_ollama_model",
        "digiauditor_findings",
      ]
      keysToClear.forEach((key) => localStorage.removeItem(key))

      // Reset state
      setSelectedStandard("iso9001")
      setCustomPrompts(DEFAULT_PROMPTS)
      setPromptText(DEFAULT_PROMPTS["iso9001"])
      setUploadedPromptName("")
      setUploadedFiles([])
      setNotesText("")
      setAiProvider("mock")
      setGeminiKey("")
      setGeminiModel("gemini-3-flash")
      setOllamaUrl("http://localhost:11434")
      setOllamaModel("llama3")
      setShowSettings(false)
      setFindings([])
      setFilterType("All")
      setFilterSearch("")
      setEditingFinding(null)
      setIsProcessing(false)
      setProcessingLogs([])
      setShowPromptEditor(false)

      showToast("Application has been reset to startup state.", "info")
    }
  }

  // --- EXPORTS ---
  // Export to JSON
  const exportJSON = () => {
    const dataStr = JSON.stringify(findings, null, 2)
    const blob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `DigiAuditor_Report_${selectedStandard.toUpperCase()}_${Date.now()}.json`
    link.click()
    showToast("Exported findings to JSON file!")
  }

  // Export to CSV
  const exportCSV = () => {
    const headers = [
      "Standard",
      "Clause",
      "Type",
      "Evidence",
      "Audit Finding",
      "Corrective Recommendation",
      "Status",
    ]
    const rows = findings.map((f) => [
      f.standard,
      `"${f.clause.replace(/"/g, '""')}"`,
      f.type,
      `"${f.evidence.replace(/"/g, '""')}"`,
      `"${f.finding.replace(/"/g, '""')}"`,
      `"${f.recommendation.replace(/"/g, '""')}"`,
      f.status,
    ])

    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.join(",")),
    ].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `DigiAuditor_Report_${Date.now()}.csv`
    link.click()
    showToast("Exported findings to CSV file!")
  }

  // Print Report (Triggers native print with styling)
  const triggerPrint = () => {
    window.print()
  }

  // --- FILTERS & STATS ---
  const standardFiltered = findings.filter((f) => {
    return (
      selectedStandard === "combined" ||
      (selectedStandard === "iso9001" &&
        f.standard.toLowerCase().includes("9001")) ||
      (selectedStandard === "iso14001" &&
        f.standard.toLowerCase().includes("14001"))
    )
  })

  const filteredFindings = standardFiltered.filter((f) => {
    const matchesType =
      filterType === "All" ||
      f.type === filterType ||
      (filterType === "Confirmed" && f.status === "Confirmed") ||
      (filterType === "Drafted" && f.status === "Drafted")
    const matchesSearch =
      filterSearch === "" ||
      f.clause.toLowerCase().includes(filterSearch.toLowerCase()) ||
      f.finding.toLowerCase().includes(filterSearch.toLowerCase()) ||
      f.evidence.toLowerCase().includes(filterSearch.toLowerCase())
    return matchesType && matchesSearch
  })

  const stats = {
    total: standardFiltered.length,
    major: standardFiltered.filter((f) => f.type === "Major Non-Conformity")
      .length,
    minor: standardFiltered.filter((f) => f.type === "Minor Non-Conformity")
      .length,
    ofi: standardFiltered.filter(
      (f) => f.type === "Opportunity for Improvement",
    ).length,
    conformity: standardFiltered.filter((f) => f.type === "Conformity").length,
    confirmed: standardFiltered.filter((f) => f.status === "Confirmed").length,
  }

  return (
    <div
      style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}
    >
      {/* Toast Alert */}
      {toast && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            zIndex: 9999,
            background:
              toast.type === "error"
                ? "var(--danger)"
                : toast.type === "info"
                  ? "var(--primary)"
                  : "var(--success)",
            color: "#fff",
            padding: "12px 20px",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontFamily: "var(--font-title)",
            fontSize: "0.95rem",
            animation: "fadeIn 0.3s ease-out",
            border: "1px solid rgba(255,255,255,0.2)",
          }}
        >
          {toast.type === "error" ? (
            <AlertTriangle size={18} />
          ) : toast.type === "info" ? (
            <Info size={18} />
          ) : (
            <CheckCircle size={18} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER NAVBAR */}
      <header
        className="glass-card"
        style={{
          margin: "20px 20px 10px 20px",
          padding: "16px 30px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "rgba(15, 23, 42, 0.8)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              background:
                "linear-gradient(135deg, var(--primary) 0%, #a5b4fc 100%)",
              padding: "10px",
              borderRadius: "var(--radius-md)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 15px rgba(99,102,241,0.4)",
            }}
          >
            <Shield size={24} color="#fff" />
          </div>
          <div>
            <h1
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                margin: 0,
                letterSpacing: "-0.02em",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              DigiAuditor{" "}
              <span
                style={{
                  fontSize: "0.75rem",
                  background: "rgba(99, 102, 241, 0.15)",
                  color: "var(--primary)",
                  padding: "3px 8px",
                  borderRadius: "20px",
                  border: "1px solid rgba(99, 102, 241, 0.3)",
                }}
              >
                v1.0 Pro
              </span>
            </h1>
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                margin: 0,
              }}
            >
              ISO 9001 & 14000 Intelligent AI Copilot
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {/* Quick Stats Summary */}
          <div
            className="no-print"
            style={{
              display: "flex",
              gap: "15px",
              marginRight: "15px",
              borderRight: "1px solid var(--border-color)",
              paddingRight: "20px",
            }}
          >
            <span
              style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
            >
              Total:{" "}
              <strong style={{ color: "var(--text-primary)" }}>
                {stats.total}
              </strong>
            </span>
            <span style={{ fontSize: "0.85rem", color: "var(--danger)" }}>
              Majors:{" "}
              <strong style={{ color: "var(--danger)" }}>{stats.major}</strong>
            </span>
            <span style={{ fontSize: "0.85rem", color: "var(--warning)" }}>
              Minors:{" "}
              <strong style={{ color: "var(--warning)" }}>{stats.minor}</strong>
            </span>
          </div>

          {/* Standard Target Selector */}
          <div
            style={{
              display: "flex",
              background: "rgba(0,0,0,0.3)",
              padding: "4px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-color)",
            }}
          >
            <button
              onClick={() => handleStandardChange("iso9001")}
              style={{
                background:
                  selectedStandard === "iso9001"
                    ? "var(--primary)"
                    : "transparent",
                color:
                  selectedStandard === "iso9001"
                    ? "#fff"
                    : "var(--text-secondary)",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "0.85rem",
              }}
            >
              ISO 9001
            </button>
            <button
              onClick={() => handleStandardChange("iso14001")}
              style={{
                background:
                  selectedStandard === "iso14001"
                    ? "var(--primary)"
                    : "transparent",
                color:
                  selectedStandard === "iso14001"
                    ? "#fff"
                    : "var(--text-secondary)",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "0.85rem",
              }}
            >
              ISO 14001
            </button>
            <button
              onClick={() => handleStandardChange("combined")}
              style={{
                background:
                  selectedStandard === "combined"
                    ? "var(--primary)"
                    : "transparent",
                color:
                  selectedStandard === "combined"
                    ? "#fff"
                    : "var(--text-secondary)",
                padding: "6px 12px",
                borderRadius: "6px",
                fontSize: "0.85rem",
              }}
            >
              Combined
            </button>
          </div>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="no-print"
            style={{
              background: showSettings
                ? "var(--bg-card-hover)"
                : "rgba(255,255,255,0.05)",
              color: "var(--text-primary)",
              padding: "10px",
              borderRadius: "var(--radius-sm)",
              display: "flex",
              alignItems: "center",
              border: "1px solid var(--border-color)",
            }}
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* SETTINGS PANEL DRAW-OUT */}
      {showSettings && (
        <section
          className="glass-card animate-fade-in no-print"
          style={{
            margin: "0 20px 10px 20px",
            background: "rgba(15, 23, 42, 0.95)",
            border: "1px solid var(--primary)",
            boxShadow: "0 0 20px rgba(99, 102, 241, 0.15)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h2
              style={{
                fontSize: "1.2rem",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: 0,
              }}
            >
              <Settings size={20} color="var(--primary)" /> AI Engine
              Configuration
            </h2>
            <button
              onClick={() => setShowSettings(false)}
              style={{
                background: "transparent",
                color: "var(--text-secondary)",
              }}
            >
              <X size={18} />
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Engine Selector */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                Active AI Provider
              </label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                style={{ width: "100%", padding: "10px" }}
              >
                <option value="mock">
                  Local DigiAuditor Sandbox (Offline / Instant Demo)
                </option>
                <option value="gemini">
                  Google Gemini AI Gateway (Direct Cloud API)
                </option>
                <option value="ollama">
                  Ollama Local LLM (100% Offline & Private)
                </option>
              </select>
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  marginTop: "6px",
                }}
              >
                {aiProvider === "mock" &&
                  "Uses high-fidelity local templates. Excellent for testing layout and exports without keys."}
                {aiProvider === "gemini" &&
                  "Recommended. Ultra-fast, highly accurate reasoning using direct browser integration."}
                {aiProvider === "ollama" &&
                  "Best for secret/confidential enterprise data. Queries are kept completely within your computer."}
              </p>
            </div>

            {/* Gemini settings */}
            {/* Gemini settings */}
            {aiProvider === "gemini" && (
              <div className="animate-fade-in">
                <label
                  style={{
                    display: "block",
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: 600,
                  }}
                >
                  Gemini API Key (Optional if set in .env)
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  placeholder="Paste your API key here..."
                  onChange={(e) => handleSaveGeminiKey(e.target.value)}
                  style={{ width: "100%", marginBottom: "10px" }}
                />
                <label
                  style={{
                    display: "block",
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: 600,
                  }}
                >
                  Model Selection
                </label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  style={{ width: "100%" }}
                >
                  <option value="gemini-3-flash">
                    Gemini 3 Flash (Default)
                  </option>
                  <option value="gemini-2.5-flash">
                    Gemini 2.5 Flash (Updated)
                  </option>
                  <option value="gemini-2.5-pro">
                    Gemini 2.5 Pro (Deep Reasoning)
                  </option>
                  <option value="gemini-1.5-pro">
                    Gemini 1.5 Pro (Legacy)
                  </option>
                </select>
              </div>
            )}

            {/* Ollama settings */}
            {aiProvider === "ollama" && (
              <div className="animate-fade-in">
                <label
                  style={{
                    display: "block",
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: 600,
                  }}
                >
                  Ollama Server Endpoint
                </label>
                <input
                  type="text"
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                  style={{ width: "100%", marginBottom: "10px" }}
                />
                <label
                  style={{
                    display: "block",
                    fontSize: "0.85rem",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: 600,
                  }}
                >
                  Ollama Model Tag
                </label>
                <input
                  type="text"
                  value={ollamaModel}
                  placeholder="e.g. llama3, mistral, qwen2"
                  onChange={(e) => setOllamaModel(e.target.value)}
                  style={{ width: "100%" }}
                />
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    marginTop: "8px",
                  }}
                >
                  Ensure Ollama is running and API access is open
                  (`OLLAMA_ORIGINS="*" ollama serve`).
                </p>
              </div>
            )}

            {/* General state reset */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                Reset & Sandbox
              </label>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Revert findings table back to the standard evaluation templates?",
                      )
                    ) {
                      updateFindingsState(INITIAL_MOCK_FINDINGS)
                      showToast(
                        "Reverted table back to onboarding demo findings",
                        "info",
                      )
                    }
                  }}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    color: "var(--text-primary)",
                    padding: "10px 14px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border-color)",
                    fontSize: "0.85rem",
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <RefreshCw size={14} /> Restore Demo Findings
                </button>
                <button
                  onClick={() => {
                    if (confirm("Clear the entire findings grid?")) {
                      updateFindingsState([])
                      showToast("Table fully cleared", "info")
                    }
                  }}
                  style={{
                    background: "rgba(239, 68, 68, 0.1)",
                    color: "var(--danger)",
                    padding: "10px 14px",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid rgba(239, 68, 68, 0.2)",
                    fontSize: "0.85rem",
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <Trash2 size={14} /> Clear All Grid
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CORE WORKSPACE GRID */}
      <main
        style={{
          flex: 1,
          padding: "0 20px 20px 20px",
          display: "grid",
          gridTemplateColumns: "minmax(350px, 450px) 1fr",
          gap: "20px",
          alignItems: "start",
        }}
        className="no-print"
      >
        {/* LEFT COLUMN: UPLOADER, NOTES COMPILER, AND SYSTEM PROMPTS */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* SECTION 1: PROMPT MANAGER (LOAD & CONFIG PROMPT) */}
          <div className="glass-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "14px",
              }}
            >
              <h3
                style={{
                  fontSize: "1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  margin: 0,
                }}
              >
                <Sparkles size={16} color="var(--primary)" /> 1. System Prompt
                Engine
              </h3>
              <div style={{ display: "flex", gap: "8px" }}>
                <label
                  style={{
                    cursor: "pointer",
                    background: "rgba(255,255,255,0.05)",
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "0.75rem",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-color)",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Upload size={12} /> Upload Prompt
                  <input
                    type="file"
                    accept=".txt,.md"
                    onChange={handlePromptUpload}
                    style={{ display: "none" }}
                  />
                </label>
                <button
                  onClick={() => setShowPromptEditor(!showPromptEditor)}
                  style={{
                    background: "transparent",
                    color: "var(--text-secondary)",
                    fontSize: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  {showPromptEditor ? <X size={12} /> : <Eye size={12} />}
                  {showPromptEditor ? "Hide Prompt" : "View/Edit"}
                </button>
              </div>
            </div>

            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                margin: 0,
              }}
            >
              The dynamic prompt determines how AI evaluates notes and shapes
              findings. Loaded automatically for{" "}
              <strong>{selectedStandard.toUpperCase()}</strong>.
            </p>

            {uploadedPromptName && (
              <div style={{ marginTop: "10px", display: "flex" }}>
                <div
                  style={{
                    background: "rgba(99, 102, 241, 0.15)",
                    border: "1px solid rgba(99, 102, 241, 0.3)",
                    padding: "4px 10px",
                    borderRadius: "20px",
                    fontSize: "0.75rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#818cf8",
                  }}
                >
                  <Sparkles size={10} color="#818cf8" />
                  <span>
                    Prompt: <strong>{uploadedPromptName}</strong>
                  </span>
                  <button
                    onClick={removeCustomPromptFile}
                    style={{
                      background: "transparent",
                      color: "#a5b4fc",
                      padding: 0,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      border: "none",
                    }}
                    title="Remove custom prompt file"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            )}

            {showPromptEditor && (
              <div className="animate-fade-in" style={{ marginTop: "12px" }}>
                <textarea
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  style={{
                    width: "100%",
                    height: "180px",
                    fontFamily: "monospace",
                    fontSize: "0.75rem",
                    lineHeight: "1.4",
                    background: "#090d16",
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "10px",
                    alignItems: "center",
                  }}
                >
                  <button
                    onClick={restoreFactoryDefaultPrompt}
                    style={{
                      fontSize: "0.75rem",
                      background: "transparent",
                      color: "var(--text-muted)",
                      textDecoration: "underline",
                      padding: 0,
                    }}
                  >
                    Restore Factory Default
                  </button>
                  <button
                    onClick={saveCurrentAsDefaultPrompt}
                    style={{
                      fontSize: "0.8rem",
                      background: "var(--primary)",
                      color: "#fff",
                      padding: "6px 12px",
                      borderRadius: "var(--radius-sm)",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      boxShadow: "0 2px 6px rgba(99,102,241,0.2)",
                    }}
                  >
                    <Check size={12} /> Save as Custom Default
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: FILE UPLOADERS & NOTES */}
          <div
            className="glass-card"
            style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3
                style={{
                  fontSize: "1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  margin: 0,
                }}
              >
                <FileText size={16} color="var(--primary)" /> 2. Upload Audit
                Notes
              </h3>
              {uploadedFiles.length > 0 && (
                <button
                  onClick={clearFiles}
                  style={{
                    background: "transparent",
                    color: "var(--danger)",
                    fontSize: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                >
                  <Trash2 size={12} /> Clear Files
                </button>
              )}
            </div>

            {/* Drag & Drop Zone */}
            <div
              style={{
                border: "2px dashed var(--border-color)",
                borderRadius: "var(--radius-md)",
                padding: "24px",
                textAlign: "center",
                background: "rgba(255, 255, 255, 0.01)",
                cursor: "pointer",
                transition: "var(--transition-smooth)",
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const droppedFiles = Array.from(e.dataTransfer.files)
                // Trigger FileReader flow
                const mockEvent = { target: { files: droppedFiles } }
                handleFileUpload(mockEvent)
              }}
              onClick={handleUploadClick}
            >
              <Upload
                size={32}
                color="var(--text-muted)"
                style={{ margin: "0 auto 10px auto", display: "block" }}
              />
              <p
                style={{
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  marginBottom: "4px",
                }}
              >
                Drag & drop audit files here
              </p>
              <p
                style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}
              >
                Supports .txt, .md, .csv, .json, .docx notes recorded by auditor
              </p>
              <input
                id="notes-file-input"
                type="file"
                multiple
                accept=".txt,.md,.csv,.json,.docx"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </div>

            {/* Uploaded Files Pills */}
            {uploadedFiles.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {uploadedFiles.map((file, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--border-color)",
                      padding: "6px 12px",
                      borderRadius: "20px",
                      fontSize: "0.75rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FileCode size={12} color="var(--primary)" />
                    <span>{file.name}</span>
                    <span style={{ color: "var(--text-muted)" }}>
                      ({file.size})
                    </span>
                    <button
                      onClick={() => removeUploadedFile(file.name)}
                      style={{
                        background: "transparent",
                        color: "var(--text-muted)",
                        padding: 0,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        marginLeft: "2px",
                        border: "none",
                      }}
                      title={`Remove ${file.name}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Compiled Audit Notes Textarea */}
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                  marginBottom: "6px",
                  fontWeight: 600,
                }}
              >
                Compiled Audit Notes Context
              </label>
              <textarea
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Upload files above OR paste/type your raw audit records, quotes, observations, and notes directly here..."
                style={{
                  width: "100%",
                  height: "220px",
                  fontSize: "0.85rem",
                  lineHeight: "1.5",
                  background: "rgba(0,0,0,0.2)",
                  resize: "vertical",
                }}
              />
            </div>

            {/* RUN AI AUDIT BUTTON */}
            {(() => {
              const hasNotesContent =
                uploadedFiles.length > 0 || notesText.trim().length > 0
              const isDisabled = isProcessing || !hasNotesContent

              return (
                <button
                  onClick={runAIAudit}
                  disabled={isDisabled}
                  style={{
                    width: "100%",
                    background: isProcessing
                      ? "var(--text-muted)"
                      : !hasNotesContent
                        ? "rgba(255, 255, 255, 0.04)"
                        : "linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)",
                    color: isDisabled ? "var(--text-muted)" : "#fff",
                    padding: "14px 20px",
                    borderRadius: "var(--radius-md)",
                    border:
                      !hasNotesContent && !isProcessing
                        ? "1px solid var(--border-color)"
                        : "none",
                    fontSize: "1rem",
                    fontWeight: 650,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: isDisabled
                      ? "none"
                      : "0 4px 20px rgba(99, 102, 241, 0.3)",
                    animation: isDisabled ? "none" : "pulse-glow 3s infinite",
                    cursor: isDisabled ? "not-allowed" : "pointer",
                    transition: "all 0.25s ease",
                  }}
                >
                  <Play
                    size={16}
                    fill={isDisabled ? "var(--text-muted)" : "#fff"}
                    color={isDisabled ? "var(--text-muted)" : "#fff"}
                  />
                  {isProcessing
                    ? "Processing with AI..."
                    : !hasNotesContent
                      ? "Provide Notes to Analyze"
                      : "Analyze Notes & Generate Findings"}
                </button>
              )
            })()}
          </div>

          {/* AI PROCESSING CONSOLE LOGS */}
          {isProcessing && (
            <div
              className="glass-card animate-fade-in"
              style={{ background: "#070a12", border: "1px solid #1e293b" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                <span
                  className="spinner"
                  style={{
                    width: "12px",
                    height: "12px",
                    border: "2px solid rgba(255,255,255,0.1)",
                    borderTopColor: "var(--primary)",
                    borderRadius: "50%",
                    display: "inline-block",
                    animation: "spin 1s linear infinite",
                  }}
                ></span>
                <span
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Audit AI Logs
                </span>
              </div>
              <div
                style={{
                  maxHeight: "120px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                {processingLogs.map((log, idx) => (
                  <div
                    key={idx}
                    style={{
                      fontFamily: "monospace",
                      fontSize: "0.75rem",
                      color: log.startsWith("ERROR")
                        ? "var(--danger)"
                        : log.startsWith("Success")
                          ? "var(--success)"
                          : "#e2e8f0",
                      lineHeight: "1.4",
                    }}
                  >
                    &gt; {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: DASHBOARD & WORKABLE TABLE GRID */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* METRIC CARD DASHBOARD */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
              gap: "12px",
            }}
          >
            <div
              className="glass-card"
              style={{
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                background: "rgba(99, 102, 241, 0.05)",
              }}
            >
              <span
                style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}
              >
                Findings
              </span>
              <strong
                style={{ fontSize: "1.6rem", color: "var(--text-primary)" }}
              >
                {stats.total}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                {stats.confirmed} Confirmed
              </span>
            </div>

            <div
              className="glass-card"
              style={{
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                background: "rgba(239, 68, 68, 0.05)",
                borderLeft: "3px solid var(--danger)",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "var(--danger)" }}>
                Major NC
              </span>
              <strong style={{ fontSize: "1.6rem", color: "var(--danger)" }}>
                {stats.major}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                Critical Gaps
              </span>
            </div>

            <div
              className="glass-card"
              style={{
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                background: "rgba(245, 158, 11, 0.05)",
                borderLeft: "3px solid var(--warning)",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "var(--warning)" }}>
                Minor NC
              </span>
              <strong style={{ fontSize: "1.6rem", color: "var(--warning)" }}>
                {stats.minor}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                Mild Gaps
              </span>
            </div>

            <div
              className="glass-card"
              style={{
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                background: "rgba(59, 130, 246, 0.05)",
                borderLeft: "3px solid #3b82f6",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "#3b82f6" }}>OFI</span>
              <strong style={{ fontSize: "1.6rem", color: "#3b82f6" }}>
                {stats.ofi}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                Opportunities
              </span>
            </div>

            <div
              className="glass-card"
              style={{
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                background: "rgba(16, 185, 129, 0.05)",
                borderLeft: "3px solid var(--success)",
              }}
            >
              <span style={{ fontSize: "0.75rem", color: "var(--success)" }}>
                Conformities
              </span>
              <strong style={{ fontSize: "1.6rem", color: "var(--success)" }}>
                {stats.conformity}
              </strong>
              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                Good Practices
              </span>
            </div>
          </section>

          {/* FINDINGS GRID CONTAINER */}
          <div
            className="glass-card"
            style={{ padding: "20px 0 0 0", overflow: "hidden" }}
          >
            {/* Filter toolbar */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0 24px 16px 24px",
                gap: "12px",
                borderBottom: "1px solid var(--border-color)",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <h3 style={{ fontSize: "1.1rem", margin: 0 }}>
                  Audit Findings Grid
                </h3>
                <span
                  style={{
                    fontSize: "0.75rem",
                    background: "var(--bg-main)",
                    border: "1px solid var(--border-color)",
                    color: "var(--text-secondary)",
                    padding: "2px 8px",
                    borderRadius: "12px",
                  }}
                >
                  {filteredFindings.length} displayed
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                {/* Reset App Button */}
                <button
                  onClick={resetApp}
                  style={{
                    background: "rgba(239, 68, 68, 0.1)",
                    color: "var(--danger)",
                    padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.85rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    border: "1px solid rgba(239, 68, 68, 0.2)",
                    transition: "var(--transition-smooth)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--danger)"
                    e.currentTarget.style.color = "#fff"
                    e.currentTarget.style.boxShadow =
                      "0 0 10px rgba(239, 68, 68, 0.4)"
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)"
                    e.currentTarget.style.color = "var(--danger)"
                    e.currentTarget.style.boxShadow = "none"
                  }}
                  title="Reset application to startup state"
                >
                  <RefreshCw size={14} /> Reset
                </button>

                {/* Search */}
                <input
                  type="text"
                  value={filterSearch}
                  placeholder="Filter findings, clause..."
                  onChange={(e) => setFilterSearch(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    fontSize: "0.85rem",
                    maxWidth: "180px",
                  }}
                />

                {/* Classification filter */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  style={{ padding: "6px 10px", fontSize: "0.85rem" }}
                >
                  <option value="All">All Types</option>
                  <option value="Major Non-Conformity">Major NC</option>
                  <option value="Minor Non-Conformity">Minor NC</option>
                  <option value="Opportunity for Improvement">OFI</option>
                  <option value="Conformity">Conformities</option>
                  <option value="Confirmed">Confirmed Status</option>
                  <option value="Drafted">Drafted Status</option>
                </select>

                {/* Add Manual Button */}
                <button
                  onClick={addManualFinding}
                  style={{
                    background: "rgba(99, 102, 241, 0.1)",
                    color: "var(--primary)",
                    padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "0.85rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    border: "1px solid rgba(99,102,241,0.2)",
                  }}
                >
                  <Plus size={14} /> Add Finding
                </button>
              </div>
            </div>

            {/* Findings Table */}
            <div
              style={{
                overflowX: "auto",
                overflowY: "auto",
                maxHeight: "550px",
              }}
            >
              {filteredFindings.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "60px 20px",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Shield
                    size={48}
                    color="var(--text-muted)"
                    style={{ margin: "0 auto 12px auto", display: "block" }}
                  />
                  <p
                    style={{
                      fontWeight: 650,
                      fontSize: "1.05rem",
                      color: "var(--text-primary)",
                    }}
                  >
                    {findings.length === 0
                      ? "Welcome to DigiAuditor Grid"
                      : "No findings match your filters"}
                  </p>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      marginTop: "4px",
                      maxWidth: "380px",
                      margin: "4px auto 0 auto",
                      lineHeight: "1.4",
                    }}
                  >
                    {findings.length === 0
                      ? "Upload note files (Word docs, text, etc.) or type notes in the compiler panel, then run the AI Engine to instantly generate findings."
                      : "Adjust your standard tabs, type search terms, or click 'Add Finding' to manually draft compliance reports."}
                  </p>
                </div>
              ) : (
                <table className="findings-table">
                  <thead>
                    <tr>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                          width: "120px",
                        }}
                      >
                        Standard
                      </th>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                          width: "180px",
                        }}
                      >
                        Clause
                      </th>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                          width: "160px",
                        }}
                      >
                        Classification
                      </th>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                        }}
                      >
                        Audit finding & Evidence Summary
                      </th>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                          width: "100px",
                          textAlign: "center",
                        }}
                      >
                        Confirm
                      </th>
                      <th
                        style={{
                          position: "sticky",
                          top: 0,
                          background: "var(--bg-main)",
                          zIndex: 2,
                          width: "110px",
                          textAlign: "center",
                        }}
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFindings.map((finding) => (
                      <tr key={finding.id}>
                        {/* Standard */}
                        <td>
                          <select
                            value={finding.standard}
                            onChange={(e) =>
                              handleInlineChange(
                                finding.id,
                                "standard",
                                e.target.value,
                              )
                            }
                            style={{
                              background: "transparent",
                              border: "none",
                              padding: 0,
                              fontSize: "0.85rem",
                              color: "var(--text-primary)",
                              cursor: "pointer",
                            }}
                          >
                            <option value="ISO 9001:2015">ISO 9001</option>
                            <option value="ISO 14001:2015">ISO 14001</option>
                          </select>
                        </td>

                        {/* Clause */}
                        <td>
                          <div
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) =>
                              handleInlineChange(
                                finding.id,
                                "clause",
                                e.currentTarget.innerText,
                              )
                            }
                            style={{
                              fontSize: "0.85rem",
                              fontWeight: 600,
                              color: "var(--text-primary)",
                              lineHeight: "1.4",
                              wordBreak: "break-word",
                              whiteSpace: "normal",
                              outline: "none",
                              padding: "4px 6px",
                              borderRadius: "4px",
                              cursor: "text",
                              transition: "background 0.2s",
                              width: "100%",
                              minHeight: "28px",
                            }}
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.background =
                                "rgba(255,255,255,0.05)")
                            }
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.background = "transparent")
                            }
                          >
                            {finding.clause}
                          </div>
                        </td>

                        {/* Classification */}
                        <td>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "4px 8px",
                              borderRadius: "12px",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              background:
                                finding.type === "Major Non-Conformity"
                                  ? "rgba(239, 68, 68, 0.15)"
                                  : finding.type === "Minor Non-Conformity"
                                    ? "rgba(245, 158, 11, 0.15)"
                                    : finding.type ===
                                        "Opportunity for Improvement"
                                      ? "rgba(59, 130, 246, 0.15)"
                                      : "rgba(16, 185, 129, 0.15)",
                              color:
                                finding.type === "Major Non-Conformity"
                                  ? "var(--danger)"
                                  : finding.type === "Minor Non-Conformity"
                                    ? "var(--warning)"
                                    : finding.type ===
                                        "Opportunity for Improvement"
                                      ? "#60a5fa"
                                      : "var(--success)",
                              border: "1px solid currentColor",
                            }}
                          >
                            <select
                              value={finding.type}
                              onChange={(e) =>
                                handleInlineChange(
                                  finding.id,
                                  "type",
                                  e.target.value,
                                )
                              }
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "inherit",
                                fontSize: "inherit",
                                fontWeight: "inherit",
                                padding: 0,
                                cursor: "pointer",
                              }}
                            >
                              <option value="Major Non-Conformity">
                                Major NC
                              </option>
                              <option value="Minor Non-Conformity">
                                Minor NC
                              </option>
                              <option value="Opportunity for Improvement">
                                OFI
                              </option>
                              <option value="Conformity">Conformity</option>
                            </select>
                          </span>
                        </td>

                        {/* Audit Details */}
                        <td>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "4px",
                            }}
                          >
                            <div
                              style={{
                                fontSize: "0.85rem",
                                fontWeight: 650,
                                color: "var(--text-primary)",
                              }}
                            >
                              <span
                                style={{
                                  color: "var(--text-muted)",
                                  fontSize: "0.75rem",
                                  marginRight: "6px",
                                }}
                              >
                                Observation:
                              </span>
                              {finding.finding}
                            </div>
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "var(--text-secondary)",
                                fontStyle: "italic",
                              }}
                            >
                              <span
                                style={{
                                  color: "var(--text-muted)",
                                  fontSize: "0.75rem",
                                  notStyle: "normal",
                                  marginRight: "6px",
                                }}
                              >
                                Evidence:
                              </span>
                              "{finding.evidence}"
                            </div>
                            <div
                              style={{
                                fontSize: "0.8rem",
                                color: "#818cf8",
                                marginTop: "2px",
                              }}
                            >
                              <span
                                style={{
                                  color: "var(--text-muted)",
                                  fontSize: "0.75rem",
                                  marginRight: "6px",
                                }}
                              >
                                Recommendation:
                              </span>
                              {finding.recommendation}
                            </div>
                          </div>
                        </td>

                        {/* Status Toggle */}
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => toggleStatus(finding.id)}
                            style={{
                              background: "transparent",
                              color:
                                finding.status === "Confirmed"
                                  ? "var(--success)"
                                  : "var(--text-muted)",
                              padding: "6px",
                              borderRadius: "50%",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transition: "var(--transition-smooth)",
                            }}
                            title={
                              finding.status === "Confirmed"
                                ? "Mark as Draft"
                                : "Mark as Confirmed"
                            }
                          >
                            <CheckCircle
                              size={20}
                              fill={
                                finding.status === "Confirmed"
                                  ? "var(--success-glow)"
                                  : "transparent"
                              }
                            />
                          </button>
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: "center" }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "center",
                              gap: "8px",
                            }}
                          >
                            <button
                              onClick={() => handleEditClick(finding)}
                              style={{
                                background: "rgba(255,255,255,0.05)",
                                color: "var(--text-primary)",
                                padding: "6px",
                                borderRadius: "4px",
                                border: "1px solid var(--border-color)",
                                display: "inline-flex",
                              }}
                              title="Edit finding details"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => deleteFinding(finding.id)}
                              style={{
                                background: "rgba(239, 68, 68, 0.05)",
                                color: "var(--danger)",
                                padding: "6px",
                                borderRadius: "4px",
                                border: "1px solid rgba(239, 68, 68, 0.1)",
                                display: "inline-flex",
                              }}
                              title="Delete finding"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Bottom Export Bar */}
            {findings.length > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 24px",
                  background: "rgba(0,0,0,0.2)",
                  borderTop: "1px solid var(--border-color)",
                }}
              >
                <span
                  style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                >
                  Secure local execution. No data is stored externally.
                </span>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={exportJSON}
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      color: "var(--text-primary)",
                      padding: "8px 14px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.85rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Download size={14} /> Export JSON
                  </button>
                  <button
                    onClick={exportCSV}
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      color: "var(--text-primary)",
                      padding: "8px 14px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.85rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                  <button
                    onClick={triggerPrint}
                    style={{
                      background: "var(--primary)",
                      color: "#fff",
                      padding: "8px 16px",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 4px 10px rgba(99, 102, 241, 0.2)",
                    }}
                  >
                    <FileText size={14} /> Print Audit Report
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer
        className="glass-card no-print"
        style={{
          margin: "10px 20px 20px 20px",
          padding: "16px",
          textAlign: "center",
          fontSize: "0.8rem",
          color: "var(--text-muted)",
          background: "rgba(15, 23, 42, 0.5)",
        }}
      >
        DigiAuditor Pro &copy; {new Date().getFullYear()} &bull; Client-Side
        Sandbox &bull; Optimized for ISO 9001 Quality &amp; ISO 14000
        Environmental Management Compliance.
      </footer>

      {/* DETAIL MODAL EDITOR */}
      {editingFinding && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.8)",
            backdropFilter: "blur(8px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
          }}
          className="no-print"
        >
          <div
            className="glass-card animate-fade-in"
            style={{
              width: "100%",
              maxWidth: "650px",
              background: "var(--bg-main)",
              border: "1px solid var(--primary)",
              boxShadow: "0 10px 30px rgba(99, 102, 241, 0.2)",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid var(--border-color)",
                paddingBottom: "12px",
              }}
            >
              <h3
                style={{
                  fontSize: "1.2rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  margin: 0,
                }}
              >
                <Edit3 size={18} color="var(--primary)" /> Edit Audit Finding
                Details
              </h3>
              <button
                onClick={() => setEditingFinding(null)}
                style={{
                  background: "transparent",
                  color: "var(--text-secondary)",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Audit Standard
                </label>
                <select
                  value={editingFinding.standard}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      standard: e.target.value,
                    })
                  }
                  style={{ width: "100%" }}
                >
                  <option value="ISO 9001:2015">ISO 9001:2015 Quality</option>
                  <option value="ISO 14001:2015">
                    ISO 14001:2015 Environmental
                  </option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Finding Classification
                </label>
                <select
                  value={editingFinding.type}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      type: e.target.value,
                    })
                  }
                  style={{ width: "100%" }}
                >
                  <option value="Major Non-Conformity">
                    Major Non-Conformity (Critical Gap)
                  </option>
                  <option value="Minor Non-Conformity">
                    Minor Non-Conformity (Mild Gap)
                  </option>
                  <option value="Opportunity for Improvement">
                    Opportunity for Improvement (OFI)
                  </option>
                  <option value="Conformity">
                    Conformity (Strength / Good Practice)
                  </option>
                </select>
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Standard Clause Section
                </label>
                <input
                  type="text"
                  value={editingFinding.clause}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      clause: e.target.value,
                    })
                  }
                  placeholder="e.g. 7.2 Competence"
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Objective Audit Evidence (Quotes/Observations)
                </label>
                <textarea
                  value={editingFinding.evidence}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      evidence: e.target.value,
                    })
                  }
                  placeholder="What objective evidence was found during audit..."
                  style={{ width: "100%", height: "80px" }}
                />
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Formulated Audit Finding Statement
                </label>
                <textarea
                  value={editingFinding.finding}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      finding: e.target.value,
                    })
                  }
                  placeholder="Professional statement explaining why this is classified as such..."
                  style={{ width: "100%", height: "80px" }}
                />
              </div>

              <div style={{ gridColumn: "span 2" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    marginBottom: "6px",
                    fontWeight: 600,
                  }}
                >
                  Corrective Action Recommendation
                </label>
                <textarea
                  value={editingFinding.recommendation}
                  onChange={(e) =>
                    setEditingFinding({
                      ...editingFinding,
                      recommendation: e.target.value,
                    })
                  }
                  placeholder="Provide suggested remediation..."
                  style={{ width: "100%", height: "80px" }}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                borderTop: "1px solid var(--border-color)",
                paddingTop: "12px",
              }}
            >
              <button
                onClick={() => setEditingFinding(null)}
                style={{
                  background: "rgba(255, 255, 255, 0.05)",
                  color: "var(--text-primary)",
                  padding: "10px 16px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.9rem",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                style={{
                  background: "var(--primary)",
                  color: "#fff",
                  padding: "10px 20px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                }}
              >
                Save Updates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT-ONLY CSS AND REPORT FORMATTING */}
      <style>{`
        /* CSS Spin Animation */
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        /* Print Layout Rules */
        @media print {
          body {
            background: #fff !important;
            color: #000 !important;
            font-family: 'Segoe UI', Arial, sans-serif !important;
            font-size: 11pt !important;
          }
          
          .no-print {
            display: none !important;
          }
          
          header, footer, .glass-card {
            border: none !important;
            background: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          
          main {
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          
          table {
            border: 1px solid #ddd !important;
            page-break-inside: auto;
          }
          
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          
          th, td {
            color: #000 !important;
            border-bottom: 1px solid #ddd !important;
            padding: 8px !important;
          }
          
          th {
            background-color: #f2f2f2 !important;
            font-weight: bold !important;
          }
        }
      `}</style>
    </div>
  )
}
