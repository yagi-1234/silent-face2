'use client'

import { Suspense, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronsLeft, ChevronsRight, Clock, Copy, Plus, Search, Settings } from 'lucide-react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { DayPicker } from 'react-day-picker'

import { fetchAiPrompt } from '@/actions/common/ai-action'
import { fetchArtist } from '@/actions/music/artist-action'
import { fetchAlbum, fetchAlbumByAlbumNo, mergeAlbum, isAlbumEdited, validateAlbum } from '@/actions/music/album-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import ConfirmModal from '@/components/ConfirmModal'
import { AiPromptForm } from '@/components/form/AiPromptForm'
import { removeErrorKey } from '@/components/form-error'
import HiddenPanel from '@/components/HiddenPanel'
import MessageBanner from '@/components/MessageBanner'
import Modal from '@/components/Modal'
import PartialDateInput from '@/components/PartialDateInput'
import { HelpButton } from '@/components/parts/HelpButton'
import { useConfirmModal } from '@/contexts/ConfirmModalContext'
import { useHistory } from '@/contexts/HistoryContext'
import { useMessage } from '@/contexts/MessageContext'
import { checkUser } from '@/contexts/RooterContext'
import { Album, initialAlbum } from '@/types/music/album-types'
import { CodeAlbumType, CodeOwnedFlag } from '@/utils/codeUtils'
import { formatDateTime } from '@/utils/dateFormat'
import { useCustomBack } from '@/utils/navigationUtils'
import { removeArticle, convertToRome, toLowerCase } from '@/utils/stringUtils'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading artist list...</div>}>
      <AlbumList />
    </Suspense>
  )
}
export default Page

const AlbumList = () => {

  const searchParams = useSearchParams()
  const inArtistId = searchParams.get('artist_id') ?? ''
  const inAlbumId = searchParams.get('album_id') ?? ''

  const { setIsModalOpen, setModalMessage, setConfirmHandler } = useConfirmModal()
  const { message, setMessage, messageType, setMessageType, errors, setErrors } = useMessage()
  const [hiddenPanelOpen, setHiddenPanelOpen] = useState(false)
  const { handleBack } = useCustomBack()
  const { addToHistory } = useHistory()
  const pathname = usePathname()
  const router = useRouter()

  const [album, setAlbum] = useState<Album>(initialAlbum)
  const [originalAlbum, setOriginalAlbum] = useState<Album>(initialAlbum)
  const [albumNameWork, setAlbumNameWork] = useState<string>('')
  const [aiPrompt, setAiPrompt] = useState<string>('')
  const [showAiPromptForm, setShowAiPromptForm] = useState("")

  const checkLogin = async () => {
    await checkUser()
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    setErrors(removeErrorKey(errors, name))
    setAlbum(prev => ({
      ...prev, [name]: value
    }))
  }

  const handleChangeNumber = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setErrors(removeErrorKey(errors, name))
    setAlbum(prev => ({
      ...prev, [name]: value === '' ? null : Number(value)
    }))
  }

  const handleNameOneToZero = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target
    if (albumNameWork === value && album.album_name_0) return
    const albumName0 = removeArticle(toLowerCase(await convertToRome(value)))
    setErrors(removeErrorKey(errors, 'album_name_0'))
    setAlbum(prev => ({
      ...prev,
      album_name_0: albumName0
    }))
    setAlbumNameWork(value)
  }

  const handleChangeDate = (value: string, name: string) => {
    setAlbum(prev => ({
      ...prev, [name]: value
    }))
  }

  const handlePlus = () => {
    setAlbum(prev => ({
      ...prev,
      listening_count: prev.listening_count == null ? 1 : Number(prev.listening_count) + 1,
      last_listened_at: new Date(),
    }))
  }

  const handleGetAIPrompt = async () => {
    let promptText = aiPrompt
    if (!promptText) {
      const result = await fetchAiPrompt('a22af4df-3c11-432c-9be4-b191c9499085')
      promptText = result.prompt_text || ''
      setAiPrompt(promptText ?? '')
    }
    promptText = promptText.replace('{0}', album.artist_name_1).replace('{1}', album.album_name_1)
    navigator.clipboard.writeText(promptText)
  }

  const handleSetAIPrompt = () => {
    setShowAiPromptForm('a22af4df-3c11-432c-9be4-b191c9499085')
  }
  const handleAiPromptSaved = async (promptText: string) => {
    setShowAiPromptForm('')
    setAiPrompt(promptText ?? '')
  }

  const handleSave = () => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      const validationErrors = validateAlbum(album)
      if (0 < Object.keys(validationErrors).length) {
        setMessage('Validation Error!')
        setMessageType('error')
        setErrors(validationErrors)
        return
      }
      const result = await mergeAlbum(album)
      setAlbum(result)
      setOriginalAlbum(result)
      setMessage('Saved Successfully!')
      setMessageType('info')
    })
    setIsModalOpen(true)
  }

  const handleAddTask = () => {
    addToHistory({ title: 'albumForm', path: `${pathname}?${searchParams.toString()}`})
    const queryPrams = new URLSearchParams()
    queryPrams.append('artist_id', album.artist_id ?? '')
    queryPrams.append('artist_name', album.artist_name_1)
    queryPrams.append('album_id', album.album_id)
    queryPrams.append('album_name', album.album_name_1)
    router.push(`/tasks/music/musicTaskForm/?${queryPrams.toString()}`)
  }

  const handleMoveAlbum = (newAlbumNo: number) => {
    if (!album.artist_id) return
    if (isAlbumEdited(originalAlbum, album)) {
      setModalMessage('You have unsaved changes. Are you sure you want to leave this page?')
      setConfirmHandler(() => {
        moveAlbum(newAlbumNo)
        setIsModalOpen(false)
      })
      setIsModalOpen(true)
    } else moveAlbum(newAlbumNo)
    setMessage('')
  }
  const moveAlbum = async (albumNo: number) => {
    const fetchData = await fetchAlbumByAlbumNo(album.artist_id ?? '', albumNo)
    if (fetchData) {
      setAlbum(fetchData)
      setOriginalAlbum(fetchData)
      setAlbumNameWork(fetchData.album_name_1)
    } else {
      setAlbum(prev => setInitialAlbum(prev, albumNo))
      setOriginalAlbum(prev => setInitialAlbum(prev, albumNo))
      setAlbumNameWork('')
    }
  }
  const setInitialAlbum = (prev: Album, newAlbumNo: number): Album => ({
    ...initialAlbum,
    artist_id: prev.artist_id,
    artist_name_0: prev.artist_name_0,
    artist_name_1: prev.artist_name_1,
    artist_name_2: prev.artist_name_2,
    album_type: prev.album_type,
    album_no: newAlbumNo
  })

  const handleSearchTracks = () => {
    addToHistory({ title: 'albumForm', path: `${pathname}?${searchParams.toString()}`})
    const queryPrams = new URLSearchParams()
    queryPrams.append('artist_id', album.artist_id ?? '')
    queryPrams.append('artist_name', album.artist_name_1)
    queryPrams.append('album_id', album.album_id)
    queryPrams.append('album_name', album.album_name_1)
    router.push(`/music/tracks/trackSearch/?${queryPrams.toString()}`)
  }

  useEffect(() => {
    checkLogin()
    const loadAlbum = async () => {
      if (inArtistId) {
        const fetchData = await fetchArtist(inArtistId)
        const fetchData2 = {
          ...album,
          artist_id: fetchData.artist_id,
          artist_name_0: fetchData.artist_name_0,
          artist_name_1: fetchData.artist_name_1,
          artist_name_2: fetchData.artist_name_2,
        }
        setAlbum(fetchData2)
        setOriginalAlbum(fetchData2)
      } else if (inAlbumId) {
        const fetchData = await fetchAlbum(inAlbumId)
        setAlbum(fetchData)
        setOriginalAlbum(fetchData)
        setAlbumNameWork(fetchData.album_name_1)
      } else return
    }
    loadAlbum()

    const handler = (e: WindowEventMap["keydown"]) => {
      if (e.ctrlKey && e.altKey && e.key === 'd')
        setHiddenPanelOpen(prev => !prev)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="root-panel">
      <MessageBanner
          message={message}
          type={messageType}
          errors={errors}
          onClose={() => setMessage('')} />
       <div className="header-row">
        <Breadcrumb
            edited={isAlbumEdited(originalAlbum, album)} />
        <HelpButton screenName="Album Form" />
      </div>
      <h2 className="header-title">Album Form</h2>
      <p className="timestamp">{album.album_id ? "last updated at: " + formatDateTime(album.updated_at, 'yyyy/MM/dd HH:mm') + " (" + album.updated_count + ")" : '(Not registered)'}</p>
      <div>
        <div className="div-input-row">
          <label htmlFor="artist_name_1"
              className="label-fixed input-label">Artist Name
          </label>
          <input type="text"
              id="artist_name_1"
              name="artist_name_1"
              className="input-fixed w-full sm:w-160"
              readOnly={true}
              value={album.artist_name_1 ?? ''}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <label htmlFor="album_artist_name" className="input-label">Album Artist</label>
          <input type="text"
              id="album_artist_name"
              name="album_artist_name"
              className="w-full sm:w-160"
              value={album.album_artist_name ?? ''}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <label htmlFor="album_name_0" className="input-label">Album Name</label>
          <input type="text"
              id="album_name_0"
              name="album_name_0"
              className={errors.album_name_0 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={album.album_name_0}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <input type="text"
              id="album_name_1"
              name="album_name_1"
              className={errors.album_name_1 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={album.album_name_1}
              onChange={handleChange} 
              onBlur={handleNameOneToZero} />
        </div>
        <div className="div-input-row">
          <input type="text"
              id="album_name_2"
              name="album_name_2"
              className={errors.album_name_2 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={album.album_name_2}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <label htmlFor="album_type" className="input-label">Album Type</label>
          <select
              id="album_type"
              name="album_type"
              className="w-48"
              value={album.album_type}
              onChange={handleChange} >
            <option key="" value=""></option>
            {Object.entries(CodeAlbumType)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, label]) => (<option key={key} value={key}>{label}</option>
            ))}
          </select>
          <input type="number"
              id="album_no"
              name="album_no"
              className={errors.album_no ? "numeric-field isError w-20" : "numeric-field w-20"}
              value={album.album_no ?? ""}
              onChange={handleChangeNumber} />
        </div>
        <div className="div-input-row">
          <label htmlFor="released" className="input-label">Released</label>
          <PartialDateInput
              name="released"
              value={album.released ?? ""}
              onChange={handleChangeDate}
              mode="flexible" />
        </div>
        <div className="div-input-row">
          <label htmlFor="total_track_count" className="input-label">Total Track Count</label>
          <div className="div-input-left">
            <input type="number"
                id="total_track_count"
                name="total_track_count"
                className={errors.total_track_count ? "numeric-field isError w-20" : "numeric-field w-20"}
                value={album.total_track_count ?? ""}
                onChange={handleChangeNumber} />
            <button className="button-normal"
                onClick={handleSearchTracks}>
              <Search size={16} />
            </button>
          </div>
        </div>
        <div className="div-input-row">
          <label htmlFor="owned_flag" className="input-label">Owned</label>
          <div className="div-input-left">
            <select
                id="owned_flag"
                name="owned_flag"
                className="w-24 mr-2"
                value={album.owned_flag}
                onChange={handleChange} >
              <option key="" value=""></option>
              {Object.entries(CodeOwnedFlag)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([key, label]) => (<option key={key} value={key}>{label}</option>
              ))}
            </select>
            <PartialDateInput
                name="added_at"
                value={formatDateTime(album.added_at, 'yyyy/MM/dd') ?? ''}
                onChange={handleChangeDate}
                mode="flexible" />
          </div>
        </div>
        <div className="div-input-row">
          <label htmlFor="listening_count" className="input-label">Listened</label>
          <div className="div-input-left">
            <button
                className="button-plus"
                onClick={handlePlus} >
              <Plus />
            </button>
            <input type="number"
                id="listening_count"
                name="listening_count"
                className="numeric-field w-18"
                value={album.listening_count ?? ''}
                onChange={handleChange} />
            <PartialDateInput
                name="last_listened_at"
                value={formatDateTime(album.last_listened_at, 'yyyy/MM/dd') ?? ''}
                onChange={handleChangeDate}
                mode="flexible" />
          </div>
        </div>
        <div className="div-input-row">
          <label htmlFor="album_comment" className="input-label">Comment</label>
          <textarea id="album_comment"
              name="album_comment"
              rows={3}
              value={album.album_comment ?? ''}
              onChange={handleChange} >
          </textarea>
        </div>
        <div>
          <label htmlFor="ai" className="input-label">Track Search AI</label>
          <div className="div-input-left">
            <button className="button-normal"
                onClick={handleGetAIPrompt}>
              <Copy size={16} />
            </button>
            <button className="button-normal"
                onClick={handleSetAIPrompt}>
              <Settings size={16} />
            </button>
          </div>
        </div>
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(isAlbumEdited(originalAlbum, album))}>
              <ArrowLeft size={16} />
            </button>
          </div>
          <div className="footer-right">
            <button className="button-second"
                disabled={!album.album_id}
                onClick={handleAddTask}>
              <ArrowRight size={14} />
              <span>&nbsp;</span>
              <Clock size={16} />
            </button>
            <button
                name="prev_button"
                className="button-normal"
                disabled={album.album_type !== "01" || !album.album_no || album.album_no === 1}
                onClick={() => handleMoveAlbum((album.album_no ?? 0) - 1)}>
              <ChevronsLeft size={18} />
            </button>
            <button
                name="next_button"
                className="button-normal"
                disabled={album.album_type !== "01" || !album.album_no}
                onClick={() => handleMoveAlbum((album.album_no ?? 0) + 1)}>
              <ChevronsRight size={18} />
            </button>
            <button className="button-save"
                disabled={!isAlbumEdited(originalAlbum, album)}
                onClick={handleSave}>
              <Check size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal />
      {showAiPromptForm && (
        <Modal onClose={() => setShowAiPromptForm("")}>
          <AiPromptForm 
              promptId={showAiPromptForm}
              onSave={handleAiPromptSaved} />
        </Modal>
      )}
      <HiddenPanel
          isOpen={hiddenPanelOpen}
          content={
              <>
                originalAlbum:<br /> {JSON.stringify(originalAlbum)}<br />
                album:<br /> {JSON.stringify(album)}
              </>
          } />
    </div>
  )
}

type Props = {
  selected?: Date
  onSelect: (date: Date | undefined) => void
}

export function CalendarOnly({ selected, onSelect }: Props) {
  return (
    <div>
      <DayPicker
          mode="single"
          selected={selected}
          onSelect={onSelect} />
    </div>
  )
}