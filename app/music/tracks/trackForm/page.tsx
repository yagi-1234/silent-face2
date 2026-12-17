'use client'

import { Suspense, useEffect, useState } from 'react'
import { Check, ChevronsDown, ChevronsLeft, ChevronsUp, ChevronsRight, Cog, ArrowLeft, Plus } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

import { fetchArtist } from '@/actions/music/artist-action'
import { fetchAlbum, fetchArtistAlbums } from '@/actions/music/album-action'
import { fetchTrack, fetchTracksByAlbumId, fetchTrackByTrackNo, mergeTrack, isTrackEdited, validateTrack } from '@/actions/music/track-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import ComboBoxWithInput from '@/components/ComboBoxWithInput'
import { ComboBoxOption } from '@/components/ComboBoxWithInput'
import ConfirmModal from '@/components/ConfirmModal'
import { removeErrorKey } from '@/components/form-error'
import { HelpButton } from '@/components/parts/HelpButton'
import HiddenPanel from '@/components/HiddenPanel'
import MessageBanner from '@/components/MessageBanner'
import PartialDateInput from '@/components/PartialDateInput'
import { useConfirmModal } from '@/contexts/ConfirmModalContext'
import { useMessage } from '@/contexts/MessageContext'
import { checkUser } from '@/contexts/RooterContext'
import { ArtistAlbum } from '@/types/music/album-types'
import { TrackView, initialTrack } from '@/types/music/track-types'
import { formatDateTime } from '@/utils/dateFormat'
import { useCustomBack } from '@/utils/navigationUtils'
import { removeArticle, convertToRome, toLowerCase } from '@/utils/stringUtils'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading track from...</div>}>
      <TrackForm />
    </Suspense>
  )
}
export default Page

const TrackForm = () => {

  const searchParams = useSearchParams()
  const inArtistId = searchParams.get('artist_id') ?? ''
  const inAlbumId = searchParams.get('album_id') ?? ''
  const inTrackId = searchParams.get('track_id') ?? ''

  const { setIsModalOpen, setModalMessage, setConfirmHandler } = useConfirmModal()
  const { message, setMessage, messageType, setMessageType, errors, setErrors } = useMessage()
  const [hiddenPanelOpen, setHiddenPanelOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showComment, setShowComment] = useState(false)
  const { handleBack } = useCustomBack()

  const [track, setTrack] = useState<TrackView>(initialTrack)
  const [originalTrack, setOriginalTrack] = useState<TrackView>(initialTrack)
  const [artistAlbums, setArtistAlbums] = useState<ArtistAlbum[]>([])
  const [albumTracks, setAlbumTracks] = useState<ComboBoxOption[]>()
  const [trackNameWork, setTrackNameWork] = useState<string>('')

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, type, value } = event.target
    let newValue = value
    if (name === 'track_year') {
      if (value && Number(track.album_year) === Number(value))
        newValue = ''
    }
    setErrors(removeErrorKey(errors, name))
    setTrack(prev => {
      let updatedValue: unknown;
      if (type === 'checkbox') updatedValue = (event.target as HTMLInputElement).checked ? '1' : '0'
      else if (type === 'number') updatedValue = value === '' ? null : value
      else updatedValue = value ? value : null
      return {
        ...prev, [name]: updatedValue
      }
    })
  }

  const handleTrackNoChenged = (trackNo: string) => {
    if (trackNo) moveTrack(Number(trackNo))
  }

  const handleNameOneToZero = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target
    if (trackNameWork === value && track.track_name_0) return
    const trackName0 = removeArticle(toLowerCase(await convertToRome(value)))
    setErrors(removeErrorKey(errors, 'track_name_0'))
    setTrack(prev => ({
      ...prev,
      track_name_0: trackName0
    }))
    setTrackNameWork(value)
  }
  const handleChangeDate = (value: string) => {
    const newLastListenedAt = value + " " + formatDateTime(track.last_listened_at, 'HH:mm:ss')
    setTrack(prev => ({
      ...prev, last_listened_at: isNaN(new Date(newLastListenedAt).getTime()) ? prev.last_listened_at : new Date(newLastListenedAt)
    }))
  }

  const handlePlus = () => {
    setTrack(prev => ({
      ...prev,
      listening_count: prev.listening_count == null ? 1 : prev.listening_count  + 1,
      last_listened_at: new Date(),
    }))
  }

  const handleMoveTrack = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!track.album_id || !track.track_no) return
    const eventName = event.currentTarget.name
    let newTrackNo = track.track_no
    if (eventName === 'prev_button') newTrackNo = newTrackNo - 1
    if (eventName === 'next_button') newTrackNo = newTrackNo + 1
    if (isTrackEdited(originalTrack, track)) {
      setModalMessage('You have unsaved changes. Are you sure you want to leave this page?')
      setConfirmHandler(() => {
        moveTrack(newTrackNo)
      })
      setIsModalOpen(true)
    } else moveTrack(newTrackNo)
  }
  const moveTrack = async (trackNo: number) => {
    if (!track.album_id || !track.track_no) return
    setIsLoading(true)
    const fetchData = await fetchTrackByTrackNo(track.album_id, track.disc_no_for_sort, trackNo)
    if (fetchData) {
      setTrack(fetchData)
      setOriginalTrack(fetchData)
      setTrackNameWork(fetchData.track_name_1)
    } else {
      setTrack(prev => setInitialTrack(prev, trackNo))
      setOriginalTrack(prev => setInitialTrack(prev, trackNo))
      setTrackNameWork('')
    }
    setIsLoading(false)
    setIsModalOpen(false)
    setMessage('')
  }
  const setInitialTrack = (prev: TrackView, newTrackNo: number): TrackView => ({
    ...initialTrack,
    artist_id: prev.artist_id,
    artist_name_0: prev.artist_name_0,
    artist_name_1: prev.artist_name_1,
    artist_name_2: prev.artist_name_2,
    album_id: prev.album_id,
    album_name_0: prev.album_name_0,
    album_name_1: prev.album_name_1,
    album_name_2: prev.album_name_2,
    disc_no: prev.disc_no,
    track_no: newTrackNo,
    album_year: prev.album_year,
    is_bonus_track: prev.is_bonus_track
  })

  const handleSave = () => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      const validationErrors = validateTrack(track)
      if (0 < Object.keys(validationErrors).length) {
        setMessage('Validation Error!')
        setMessageType('error')
        setErrors(validationErrors)
        return
      }
      setIsLoading(true)
      const result = await mergeTrack(track)
      setTrack(result)
      setOriginalTrack(result)
      setMessage('Saved Successfully!')
      setMessageType('info')
      setIsLoading(false)
    })
    setIsModalOpen(true)
  }

  const checkLogin = async () => {
    await checkUser()
  }

  useEffect(() => {
    checkLogin()
    const loadTrack = async () => {
      let aritstId = ''
      let albumId = ''
      let discNo = null
      if (inArtistId) {
        setIsLoading(true)
        const fetchData = await fetchArtist(inArtistId)
        const fetchData2 = {
          ...track,
          artist_id: fetchData.artist_id,
          artist_name_0: fetchData.artist_name_0,
          artist_name_1: fetchData.artist_name_1,
          artist_name_2: fetchData.artist_name_2,
        }
        aritstId = fetchData.artist_id ?? ''
        albumId = fetchData2.album_id ?? ''
        setTrack(fetchData2)
        setOriginalTrack(fetchData2)
      } else if (inAlbumId) {
        setIsLoading(true)
        const fetchData = await fetchAlbum(inAlbumId)
        const fetchData2 = {
          ...track,
          artist_id: fetchData.artist_id,
          artist_name_0: fetchData.artist_name_0,
          artist_name_1: fetchData.artist_name_1,
          artist_name_2: fetchData.artist_name_2,
          album_id: fetchData.album_id,
          album_name_0: fetchData.album_name_0,
          album_name_1: fetchData.album_name_1,
          album_name_2: fetchData.album_name_2,
          album_year: Number(fetchData.released?.substring(0, 4)),
        }
        aritstId = fetchData2.artist_id ?? ''
        albumId = fetchData2.album_id ?? ''
        setTrack(fetchData2)
        setOriginalTrack(fetchData2)
      } else if (inTrackId) {
        setIsLoading(true)
        const fetchData = await fetchTrack(inTrackId)
        aritstId = fetchData.artist_id ?? ''
        albumId = fetchData.album_id ?? ''
        discNo = fetchData.disc_no
        setTrack(fetchData)
        setOriginalTrack(fetchData)
        setTrackNameWork(fetchData.track_name_1)
      } else return

      const artistAlbums = await fetchArtistAlbums(aritstId)
      setArtistAlbums(artistAlbums)
      if (albumId) {
        const albumTracks = await fetchTracksByAlbumId(discNo, albumId)
        setAlbumTracks(albumTracks)
      }
      setIsLoading(false)
    }
    loadTrack()

    const handler = (e: WindowEventMap["keydown"]) => {
      if (e.ctrlKey && e.altKey && e.key === 'd')
        setHiddenPanelOpen(prev => !prev)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="root-panel">
      {isLoading && (
        <div className="div-loading">
          <Cog className="icon-loading" />
        </div>
      )}
      <MessageBanner
          message={message}
          type={messageType}
          errors={errors}
          onClose={() => setMessage('')} />
      <div className="header-row">
        <Breadcrumb
            edited={isTrackEdited(originalTrack, track)} />
        <HelpButton
            screenName="Track Form" />
      </div>
      <div className="header-row">
        <h2 className="header-title">Track Form</h2>
        <p className="timestamp">{track.track_id ? "last updated at: " + formatDateTime(track.updated_at, 'yyyy/MM/dd HH:mm') + " (" + track.updated_count + ")" : '(Not registered)'}</p>
      </div>
      <div>
        <div className="div-input-row">
          <label htmlFor="artist_name_1" className="label-fixed input-label">Artist Name</label>
          <input type="text"
              id="artist_name_1"
              name="artist_name_1"
              className="input-fixed w-full sm:w-160"
              readOnly={true}
              value={track.artist_name_1 ?? ''}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <label htmlFor="track_artist_name"
              className="input-label">Track Artist
          </label>
          <input type="text"
              id="track_artist_name"
              name="track_artist_name"
              className="w-full sm:w-160"
              value={track.track_artist_name ?? ''}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <label htmlFor="album_name_1"
              className={track.album_id ? "label-fixed input-label" : "input-label"}>Album Name
          </label>
          <select
              id="album_id"
              name="album_id"
              className="w-full sm:w-160"
              value={track.album_id ?? ""}
              onChange={handleChange}>
            <option key="" value=""></option>
            {artistAlbums.map(artistAlbum => (
              <option key={artistAlbum.album_id} value={artistAlbum.album_id}>
                {artistAlbum.album_name_1 + ' (' + artistAlbum.released?.substring(0,4) + ')'}
              </option>
            ))}
          </select>
        </div>
        <div className="div-input-row">
          <div className="div-row-left">
            <div className="flex-1">
              <label htmlFor="track_no" className="input-label">Track No</label>
              <ComboBoxWithInput
                  options={albumTracks ?? []}
                  value={track.track_no?.toString() ?? ''}
                  onChange={(val) => (setTrack(prev => ({...prev, track_no: Number(val)})))}
                  onCommit={(val) => handleTrackNoChenged(val)} />
              <span>&ensp;/&ensp;</span>
              <span>{track.total_track_count ?? ''}</span>
            </div>
            <div className="flex-1">
              <label htmlFor="disc_no" className="input-label">Disc No</label>
              <input type="number"
                  id="disc_no"
                  name="disc_no"
                  className={errors.disc_no ? "numeric-field text-sm isError w-24" : "numeric-field text-sm w-24"}
                  value={track.disc_no ?? ''}
                  onChange={handleChange} />
            </div>
          </div>
        </div>
        <div className="div-input-row mb-0">
          <label htmlFor="track_name_0" className="input-label">Track Name</label>
          <input type="text"
              id="track_name_0"
              name="track_name_0"
              className={errors.track_name_0 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={track.track_name_0}
              onChange={handleChange} />
        </div>
        <div className="div-input-row mb-0">
          <input type="text"
              id="track_name_1"
              name="track_name_1"
              className={errors.track_name_1 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={track.track_name_1}
              onChange={handleChange}
              onBlur={handleNameOneToZero} />
        </div>
        <div className="div-input-row">
          <input type="text"
              id="track_name_2"
              name="track_name_2"
              className={errors.track_name_2 ? "isError w-full sm:w-160" : "w-full sm:w-160"}
              value={track.track_name_2 ?? ""}
              onChange={handleChange} />
        </div>
        <div className="div-input-row">
          <div className="div-row-left">
            <div className="flex-1">
              <label htmlFor="track_length" className="input-label">Length</label>
              <input type="text"
                  id="track_length"
                  name="track_length"
                  className="w-24"
                  value={track.track_length ?? ""}
                  onChange={handleChange} />
              <span>/&ensp;</span>
              <span>{track.album_track_length ?? ''}</span>
            </div>
            <div className="flex-1">
              <label htmlFor="track_year"
                  className={!track.track_year && !!track.album_year ? "label-fixed input-label" : "input-label"}>
                Year
              </label>
              <input type="number"
                  id="track_year"
                  name="track_year"
                  className={!track.track_year && !!track.album_year ? "w-24 bg-blue-100" : "w-24 "}
                  value={!!track.track_year ? track.track_year : track.album_year ? track.album_year : ""}
                  onChange={handleChange} />
            </div>
          </div>
        </div>
        <div className="div-input-row">
          <div className="div-row-left">
            <div className="flex-1">
              <label htmlFor="is_single" className="input-label">Single</label>
              <div className="div-row-left">
                <input type="checkbox"
                    id="is_single"
                    name="is_single"
                    className="w-5"
                    checked={track.is_single === '1'}
                    value={track.is_single ?? ""}
                    onChange={handleChange} />
                <input type="number"
                    id="single_no"
                    name="single_no"
                    className="numeric-field w-24"
                    value={track.single_no ?? ''}
                    onChange={handleChange} />
              </div>
            </div>
            <div className="flex-1">
              <label htmlFor="is_bonus_track" className="input-label">Bonus Track</label>
              <div className="div-row-left">
                <label className="input-check-label">
                  <input type="checkbox"
                      id="is_bonus_track"
                      name="is_bonus_track"
                      checked={track.is_bonus_track === '1'}
                      value={track.is_bonus_track ?? ""}
                      onChange={handleChange} />
                </label>
                <span>&emsp;</span>
              </div>
            </div>
          </div>
        </div>
        <div className="div-input-row">
          <label htmlFor="track_point" className="input-label">Point</label>
          <div className="div-row-left">
            <input type="checkbox"
                id="is_point_except"
                name="is_point_except"
                className="w-5"
                checked={track.is_point_except === '1'}
                value={track.is_point_except}
                onChange={handleChange} />
            <input type="number"
                id="track_point"
                name="track_point"
                className="numeric-field w-24"
                value={track.track_point ?? ''}
                onChange={handleChange} />
          </div>
        </div>
        <div className="div-input-row hidden sm:block">
          <label htmlFor="listening_count" className="input-label">Listened</label>
          <div className="div-row-left">
            <button
                className="button-plus"
                onClick={handlePlus} >
              <Plus />
            </button>
            <input type="number"
                id="listening_count"
                name="listening_count"
                className="numeric-field w-24"
                value={track.listening_count ?? ''}
                onChange={handleChange} />
            <PartialDateInput
                name="last_listened_at"
                value={formatDateTime(track.last_listened_at, "yyyy/MM/dd")}
                onChange={handleChangeDate}
                mode="flexible" />
            <span>{formatDateTime(track.last_listened_at, "HH:mm")}</span>
          </div>
        </div>
        <div className="div-input-row block sm:hidden">
          <label htmlFor="listening_count" className="input-label">Listened</label>
          <div className="div-row-left">
            <button
                className="button-plus"
                onClick={handlePlus} >
              <Plus />
            </button>
            <input type="number"
                id="listening_count"
                name="listening_count"
                className="numeric-field w-24"
                value={track.listening_count ?? ''}
                onChange={handleChange} />
          </div>
        </div>
        <div className="div-input-row block sm:hidden">
          <div className="div-row-left">
            <span className="w-7"></span>
            <PartialDateInput
                name="last_listened_at"
                value={formatDateTime(track.last_listened_at, "yyyy/MM/dd")}
                onChange={handleChangeDate}
                mode="flexible" />
            <span>{formatDateTime(track.last_listened_at, "HH:mm")}</span>
          </div>
        </div>
        <div className="div-input-row">
          <div className="input-form-full">
            <label htmlFor="track_comment">Comment</label>
            {(!!!track.track_comment) && (
              <button
                  onClick={() => setShowComment(!showComment)}>
                {showComment ? <ChevronsUp size={16} /> : <ChevronsDown size={16} />}
              </button>
            )}
            {(showComment || track.track_comment) && (
              <div className="div-row-left">
                <textarea id="track_comment"
                    name="track_comment"
                    rows={3}
                    value={track.track_comment ?? ""}
                    onChange={handleChange} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(isTrackEdited(originalTrack, track))}>
              <ArrowLeft size={16} />
            </button>
          </div>
          <div className="flex space-x-2">
            <button
                name="prev_button"
                className="button-normal"
                disabled={track.track_no === 1}
                onClick={handleMoveTrack}>
              <ChevronsLeft size={18} />
            </button>
            <button
                name="next_button"
                className="button-normal"
                onClick={handleMoveTrack}>
              <ChevronsRight size={18} />
            </button>
            <button className="button-save"
                disabled={!isTrackEdited(originalTrack, track)}
                onClick={handleSave}>
              <Check size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal />
      <HiddenPanel
          isOpen={hiddenPanelOpen}
          content={
              <>
                is_single:{track.is_single} <br />
                originalTrack:<br /> {JSON.stringify(originalTrack)}<br />
                track:<br /> {JSON.stringify(track)}
              </>
          } />
    </div>
  )
}
