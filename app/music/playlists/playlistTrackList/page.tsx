'use client'

import React from 'react'
import { Suspense, useEffect, useState } from 'react'
import clsx from 'clsx';
import { ArrowLeft, Check, CircleMinus, CirclePlus, CircleStar, CopyPlus, Disc3, Menu, Music, Pencil, Shield, SquareStar, TriangleAlert, Users } from 'lucide-react'
import { useSearchParams } from 'next/navigation'

import { fetchPlaylist, copyPlaylist, mergePlaylist, fetchPlaylistTracks, mergePlaylistTracks } from '@/actions/music/playlist-action'
import { fetchArtistTrack } from '@/actions/music/track-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import ConfirmModal from '@/components/ConfirmModal'
import { EllipsisAndTooltip } from '@/components/EllipsisAndTooltip'
import HiddenPanel from '@/components/HiddenPanel'
import MessageBanner from '@/components/MessageBanner'
import Modal from '@/components/Modal'
import { HelpButton } from '@/components/parts/HelpButton'
import { useConfirmModal } from '@/contexts/ConfirmModalContext'
import { useMessage } from '@/contexts/MessageContext'
import { checkUser } from '@/contexts/RooterContext'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { PlaylistView, initialPlaylist, PlaylistTrackView, initialPlaylistTrack } from '@/types/music/playlist-types'
import { useCustomBack } from '@/utils/navigationUtils'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading playlistTrack list...</div>}>
      <PlaylistTrackList />
    </Suspense>
  )
}
export default Page

const PlaylistTrackList = () => {

  const { setIsModalOpen, setModalMessage, setConfirmHandler } = useConfirmModal()
  const { handleBack } = useCustomBack()
  const { message, setMessage, messageType, setMessageType, errors } = useMessage()
  const searchParams = useSearchParams()
  const [hiddenPanelOpen] = useState(false)

  const [playlist, setPlaylist] = useState<PlaylistView>(initialPlaylist)
  const [playlistTracks, setPlaylistTracks] = useState<PlaylistTrackView[]>([])
  const [newPlaylistTrack, setNewPlaylistTrack] = useState<PlaylistTrackView>(initialPlaylistTrack)
  const [deletePlaylistTracks, setDeletePlaylistTracks] = useState<PlaylistTrackView[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formPlaylistTrack, setFormPlaylistTrack] = useState(initialPlaylistTrack)

  const inPlaylistId = searchParams.get('playlist_id') ?? ''

  const checkLogin = async () => {
    await checkUser()
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setPlaylist(prev => ({
      ...prev,
      [name]: value ? value : null
    }))
  }

  const handleChangeTrack = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setNewPlaylistTrack(prev => ({
      ...prev,
      [name]: value ? (event.target.type === 'number' ? Number(value) : value) : null
    }))
  }

  const handleAdd = () => {
    const newData = {
      ...newPlaylistTrack,
      playlist_track_id: 'id' + newPlaylistTrack.album_name_1 + newPlaylistTrack.track_name_1,
      playlist_id: inPlaylistId,
      rank_no: playlistTracks.length - (newPlaylistTrack.play_order ?? 0) + 2,
      edit_mode: 'i',
    }
    // console.log(playlistTracks)
    setPlaylistTracks(prev => {
      const updated = prev.map(t => {
        if ((newData.play_order ?? 0) <= (t.play_order ?? 0)) {
          return {
            ...t,
            play_order: Number(t.play_order ?? 0) + 1,
            edit_mode: t.edit_mode ? t.edit_mode : 'u'
          }
        }
        if ((newData.rank_no ?? 0) !== (playlistTracks.length - (t.play_order ?? 0) + 2)) {
          return {
            ...t,
            rank_no: playlistTracks.length - (t.play_order ?? 0) + 2,
            edit_mode: t.edit_mode ? t.edit_mode : 'u'
          }
        }
        return t
      })
      updated.push(newData)
      updated.sort((a, b) => (a.play_order ?? Infinity) - (b.play_order ?? Infinity))
      return updated
    })
    setNewPlaylistTrack(initialPlaylistTrack)
  }

  const handleSave = async () => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      await mergePlaylist(playlist)
      await mergePlaylistTracks(playlistTracks, deletePlaylistTracks)
      await loadData(inPlaylistId)
    })
    setIsModalOpen(true)
  }

  const handleCopy = async () => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      const playlistId = await copyPlaylist(playlist, playlistTracks)
      await loadData(playlistId)
    })
    setIsModalOpen(true)
  }

  const handleDelete = (playlistTrackId: string, playOrder :number) => {
    const deletePlaylistTrack = playlistTracks.find(t => t.playlist_track_id === playlistTrackId)
    if (deletePlaylistTrack) setDeletePlaylistTracks(prev => [...prev, deletePlaylistTrack])

    setPlaylistTracks(prev => {
      const filtered = prev.filter(t => t.play_order !== playOrder)
      const updated = filtered.map(t => {
        if (playOrder < (t.play_order ?? 0)) {
          return {
            ...t,
            play_order: (t.play_order ?? 0) -1,
            edit_mode: t.edit_mode ? t.edit_mode : 'u'
          }
        }
        if (playOrder > (t.play_order ?? 0)) {
          return {
            ...t,
            rank_no: playlistTracks.length - (t.play_order ?? 0),
            edit_mode: t.edit_mode ? t.edit_mode : 'u'
          }
        }
        return t
      })
      updated.sort((a, b) => (a.play_order ?? Infinity) - (b.play_order ?? Infinity))
      return updated
    })
  }

  const loadData = async (playlistId: string) => {
    const fetchData = await fetchPlaylist(playlistId)
    setPlaylist(fetchData)
    setPlaylistTracks([])
    const fetchData2 = await fetchPlaylistTracks(playlistId)
    setPlaylistTracks(fetchData2)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (active.id !== over?.id) {
      const oldIndex = playlistTracks.findIndex(playlistTrack => playlistTrack.playlist_track_id === active.id)
      const newIndex = playlistTracks.findIndex(playlistTrack => playlistTrack.playlist_track_id === over?.id)
      const newPlaylistTracks = arrayMove(playlistTracks, oldIndex, newIndex)

      const reordered = newPlaylistTracks.map((playlistTrack, index) => {
        const newPlayOrder = Number(index) + 1
        const newRankNo = playlistTracks.length - index
        const isChanged = (playlistTrack.play_order !== newPlayOrder) || (playlistTrack.rank_no !== newRankNo)
        return {
          ...playlistTrack,
          play_order: newPlayOrder,
          rank_no: newRankNo,
          edit_mode: (!playlistTrack.edit_mode && isChanged) ? 'u' : playlistTrack.edit_mode
        }
      })
      setPlaylistTracks(reordered)
    }
  }

  const setPrevRankCell = (rankNo: number | null, prevRankNo: number | null) => {
    let content = null
    if (prevRankNo && rankNo) {
      content = prevRankNo - rankNo
      if (content > 0) content = '+' + content
      if (content === 0) content = '±' + content
    }
    return content
  }

  const handleCheckTrack = async (playlistTrack: PlaylistTrackView) => {
    const fetchData = await fetchArtistTrack(playlistTrack.artist_name_1 ?? '', playlistTrack.album_name_1 ?? '', playlistTrack.track_name_1 ?? '')
    if (!fetchData) return
    setPlaylistTracks(prev =>
      prev.map(row =>
        playlistTrack.playlist_track_id === row.playlist_track_id ? {
          ...row,
          artist_id: fetchData.artist_id,
          album_id: fetchData.album_id,
          track_id: fetchData.track_id,
          edit_mode: 'u'
        } : row
      )
    )
  }

  const handleShowForm = (playlistTrack: PlaylistTrackView) => {
    setFormPlaylistTrack(playlistTrack)
    setShowForm(true)
  }

  const handleUpdate = (updateData: PlaylistTrackView) => {
    setPlaylistTracks(prev =>
      prev.map(row =>
        updateData.playlist_track_id === row.playlist_track_id ? {
          ...row,
          artist_name_1: updateData.artist_name_1,
          album_name_1: updateData.album_name_1,
          track_name_1: updateData.track_name_1,
          edit_mode: 'u'
        } : row
      )
    )
    setShowForm(false)
  }

  useEffect(() => {
    checkLogin()
    loadData(inPlaylistId)
  }, [])

  return (
    <div className="root-panel">
      <MessageBanner
          message={message}
          type={messageType}
          errors={errors}
          onClose={() => setMessage('')} />
      <div className="header-row">
        <Breadcrumb />
        <HelpButton screenName="Playlist Track List" />
      </div>
      <h2 className="header-title">PlaylistTracks</h2>
      <div>
        <div className="div-input-row">
          <label htmlFor="playlist_name" className="input-label">
            Playlist Name
          </label>
          <input type="text"
              id="playlist_name"
              name="playlist_name"
              value={playlist.playlist_name ?? ''}
              onChange={handleChange} />
        </div>
      </div>
      <div className="searchPanel">
      </div>
      <div className="hidden sm:block">
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
              items={playlistTracks.map(playlistTrack => playlistTrack.playlist_track_id ?? "")}
              strategy={verticalListSortingStrategy}>
            <table>
              <thead>
                <tr>
                  <th />
                  <th>#</th>
                  <th>Artist Name</th>
                  <th>Album Name</th>
                  <th>Track Name</th>
                  <th>Entry</th>
                  <th>Rank</th>
                  <th>+/-</th>
                  <th>Max</th>
                  <th></th>
                  <th></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {playlistTracks
                    .map((playlistTrack) => (
                  <SortableRow
                      key={playlistTrack.playlist_track_id}
                      playlistTrack={playlistTrack} 
                      onDelete={id => handleDelete(id, playlistTrack.play_order ?? 0)}
                      onCheck={() => handleCheckTrack(playlistTrack)}
                      onUpdate={() => handleShowForm(playlistTrack)} />
                ))}
                <tr>
                  <td />
                  <td>
                    <input type="number"
                        name="play_order"
                        className='w-16 numeric-field'
                        value={newPlaylistTrack.play_order ?? ""}
                        onChange={handleChangeTrack} />
                  </td>
                  <td>
                    <input type="text"
                        name="artist_name_1"
                        value={newPlaylistTrack.artist_name_1 ?? ""}
                        onChange={handleChangeTrack} />
                  </td>
                  <td>
                    <input type="text"
                        name="album_name_1"
                        value={newPlaylistTrack.album_name_1 ?? ""}
                        onChange={handleChangeTrack} />
                  </td>
                  <td>
                    <input type="text"
                        name="track_name_1"
                        value={newPlaylistTrack.track_name_1 ?? ""}
                        onChange={handleChangeTrack} />
                  </td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td></td>
                  <td>
                    <button
                        className="button-page"
                        onClick={() => handleAdd()}>
                      <CirclePlus className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </SortableContext>
        </DndContext>
      </div>
      <div className="block sm:hidden">
        <div className="div-card-area">
          {playlistTracks.map(playlistTrack => (
            <div key={playlistTrack.playlist_track_id} className="div-card">
              <div className="div-card-row card-title">
                <SquareStar size={14} />
                {playlistTrack.entry_count === 1 ? "New" : (
                  <>
                    {playlistTrack.rank_no}
                    {(playlistTrack.rank_no == playlistTrack.max_rank_no && 6 > (playlistTrack.rank_no ?? 99) && playlistTrack.max_rank_count && 1 < playlistTrack.max_rank_count) && (
                      " (" + playlistTrack.max_rank_count + ")"
                    )}
                  </>
                )}
              </div>
              <div className="div-card-row card-title">
                <Users size={14} />
                {playlistTrack.artist_name_1}
              </div>
              {playlistTrack.album_name_1 && (
                <div className="div-card-row">
                  <Disc3 size={14} />
                  {playlistTrack.album_name_1}
                </div>
              )}
              <div className="div-card-row card-title">
                <Music size={14} />
                {playlistTrack.track_name_1}
              </div>
              <div className="div-card-row">
                {playlistTrack.entry_count && playlistTrack.entry_count > 1 &&
                  <>
                    <Shield size={14} />
                    {playlistTrack.entry_count > 1 ? playlistTrack.entry_count + " Entries" : ""}
                    <CircleStar size={14} />
                    {playlistTrack.prev_rank_no ? playlistTrack.rank_no + " (" + setPrevRankCell(playlistTrack.rank_no, playlistTrack.prev_rank_no) + ")" : ""}
                  </>
                }
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(true)}>
              <ArrowLeft size={16} />
            </button>
          </div>
          <div className="footer-right">
            <button className="button-second"
                onClick={handleCopy}>
              <CopyPlus size={16} />
            </button>
            <button className="button-save"
                onClick={handleSave}>
              <Check size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal />
      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <PlaylistTrackForm
              playlistTrack={formPlaylistTrack}
              onSave={(updateData) => handleUpdate(updateData)} />
        </Modal>
      )}
      <HiddenPanel
          isOpen={hiddenPanelOpen}
          content={
              <>
              </>
          } />
    </div>
  )
}

type Props = {
  playlistTrack: PlaylistTrackView
  onDelete: (id: string, playOrder: number) => void
  onCheck: () => void
  onUpdate: () => void
}

const SortableRow = ({ playlistTrack, onDelete, onCheck, onUpdate }: Props) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: playlistTrack.playlist_track_id ?? '',
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const setPrevRankCell = (rankNo: number | null, prevRankNo: number | null) => {
    let content = null
    if (prevRankNo && rankNo) {
      content = prevRankNo - rankNo
      if (content > 0) content = '+' + content
      if (content === 0) content = '±' + content
    }
    return content
  }

  return (
    <tr
        className={clsx(
          playlistTrack.edit_mode === "i" ? "text-red-400" : "",
          playlistTrack.edit_mode === "d" ? "bg-gray-300" : "",
        )}
        ref={setNodeRef}
        style={style}>
      <td>
        {!!!playlistTrack.track_id ? (
          <button
              className="button-page"
              onClick={onCheck}>
            <TriangleAlert className="text-red-400 w-5 h-5" />
          </button>
        ) : null}
      </td>
      <td className="numeric-field">{playlistTrack.play_order}</td>
      <td>{EllipsisAndTooltip(playlistTrack.artist_name_1 ?? '', 24)}</td>
      <td>{EllipsisAndTooltip(playlistTrack.album_name_1 ?? '', 24)}</td>
      <td>{EllipsisAndTooltip(playlistTrack.track_name_1 ?? '', 24)}</td>
      <td className="numeric-field">{playlistTrack.entry_count}</td>
      <td className="numeric-field">{playlistTrack.entry_count && playlistTrack.entry_count > 1 ? playlistTrack.rank_no : "New"}</td>
      <td className="numeric-field">{setPrevRankCell(playlistTrack.rank_no, playlistTrack.prev_rank_no)}</td>
      <td className="numeric-field">
        {playlistTrack.entry_count === 1 ? "" : (
          <>
            {playlistTrack.max_rank_no}
            {playlistTrack.max_rank_count && playlistTrack.max_rank_count > 4 && (
              " (" + playlistTrack.max_rank_count + ")"
            )}
          </>
        )}
      </td>
      <td style={{ cursor: "grab" }}>
        {playlistTrack.edit_mode !== "d" && (
          <span {...attributes} {...listeners}>
            <Menu size={16} />
          </span>
        )}
      </td>
      <td>
        <button
            className="button-page"
            onClick={onUpdate}>
          <Pencil className='w-4 h-4' />
        </button>
      </td>
      <td>
        <button
            className="button-page"
            onClick={() => onDelete(playlistTrack.playlist_track_id ?? "", playlistTrack.play_order ?? 0)}>
          <CircleMinus className='w-5 h-5' />
        </button>
      </td>
    </tr>
  )
}

interface PlaylistTrackFormProps {
  playlistTrack: PlaylistTrackView
  onSave: (updateData: PlaylistTrackView) => void
}

export function PlaylistTrackForm({ playlistTrack, onSave }: PlaylistTrackFormProps) {
  
  const [updateData, setUpdateData] = useState<PlaylistTrackView>(initialPlaylistTrack)

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setUpdateData(prev => ({ ...prev, [name]: value }))
  }

  useEffect(() => {
    setUpdateData(playlistTrack)
  }, [])

  return (
    <div className="w-80 md:w-168">
      <div className="div-input-row">
        <label htmlFor="artist_name_1" className="input-label">Artist Name</label>
        <input type="text"
            id="artist_name_1"
            name="artist_name_1"
            className="w-full"
            value={updateData.artist_name_1 ?? ''}
            onChange={handleChange} />
      </div>
      <div className="div-input-row">
        <label htmlFor="album_name_1" className="input-label">Album Name</label>
        <input type="text"
            id="album_name_1"
            name="album_name_1"
            className="w-full"
            value={updateData.album_name_1 ?? ''}
            onChange={handleChange} />
      </div>
      <div className="div-input-row">
        <label htmlFor="track_name_1" className="input-label">Track Name</label>
        <input type="text"
            id="track_name_1"
            name="track_name_1"
            className="w-full"
            value={updateData.track_name_1 ?? ''}
            onChange={handleChange} />
      </div>
      <div className="flex justify-end items-center">
        <button className="button-save" onClick={() => onSave(updateData)}>
          <Check size={16}/>
        </button>
      </div>
    </div>
  )
}