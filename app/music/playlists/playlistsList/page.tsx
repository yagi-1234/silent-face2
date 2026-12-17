'use client'

import React from 'react'
import { Suspense, useEffect, useState } from 'react'
import { ArrowLeft, Group, Menu, ListPlus, Plus, Search } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import { fetchPlaylists, fetchPlaylistsCount, mergePlaylist, updatePlaylist, fetchPlaylistsByTrack } from '@/actions/music/playlist-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import ConfirmModal from '@/components/ConfirmModal'
import HiddenPanel from '@/components/HiddenPanel'
import MessageBanner from '@/components/MessageBanner'
import { HelpButton } from '@/components/parts/HelpButton'
import { useConfirmModal } from '@/contexts/ConfirmModalContext'
import { useHistory } from '@/contexts/HistoryContext'
import { useMessage } from '@/contexts/MessageContext'
import { checkUser } from '@/contexts/RooterContext'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { PlaylistView, PlaylistCondition } from '@/types/music/playlist-types'
import { initialPlaylist, initialPlaylistCondition } from '@/types/music/playlist-types'
import { useCustomBack } from '@/utils/navigationUtils'
import { ellipsis } from '@/utils/viewUtils'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading playlist list...</div>}>
      <PlaylistList />
    </Suspense>
  )
}
export default Page

const PlaylistList = () => {

  const { setIsModalOpen, setModalMessage, setConfirmHandler } = useConfirmModal()
  const { handleBack } = useCustomBack()
  const { addToHistory } = useHistory()
  const { message, setMessage, messageType, setMessageType, errors } = useMessage()
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [hiddenPanelOpen] = useState(false)
  const [condition, setCondition] = useState<PlaylistCondition>(initialPlaylistCondition)
  const [playlists, setPlaylists] = useState<PlaylistView[]>([])
  const [newPlaylist, setNewPlaylist] = useState<PlaylistView>(initialPlaylist)
  const [newSubPlaylist, setNewSubPlaylist] = useState<PlaylistView>(initialPlaylist)
  const [showFormId, setShowFormId] = useState<string>()
  const [totalPage, setTotalPage] = useState<number>(0)
  const [currentPageNo, setCurrentPageNo] = useState<number>(1)

  const checkLogin = async () => {
    await checkUser()
  }

  const handleChangeCondition = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setCondition(prev => ({
      ...prev,
      [name]: value ? value : null
    }))
  }

  const handleSearch = async () => {
    const fetchData = await fetchPlaylistsByTrack(condition, 1)
    setPlaylists(fetchData)
  }

  const checkDataCount = async () => {
    const rowCount = await fetchPlaylistsCount()
    setTotalPage((rowCount - 1) / 20 + 1)
  }
  const loadData = async (pageNo: number) => {
    setCurrentPageNo(pageNo)
    const fetchData = await fetchPlaylists(pageNo)
    setPlaylists(fetchData)
  }

  const handleSelectPage = async (pageNo: number) => {
    router.push(`/music/playlists/playlistsList?page=${pageNo}`)
    loadData(pageNo)
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setNewPlaylist(prev => ({
      ...prev,
      [name]: value ? value : null
    }))
  }
  
  const handleChangeSub = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    setNewSubPlaylist(prev => ({
      ...prev,
      [name]: value ? value : null
    }))
  }

  const handlePlus = (parentPlaylistId: string) => {
    setShowFormId(parentPlaylistId)
  }

  const handleSave = (parentPlaylistId: string, playlistName: string, dispOrder: number) => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      const newData = {
        ...newPlaylist,
        playlist_name: playlistName,
        parent_playlist_id: parentPlaylistId ? parentPlaylistId : null,
        disp_order: parentPlaylistId ? dispOrder + 1 : dispOrder + 1000,
      }
      await mergePlaylist(newData)
      loadData(currentPageNo)
      setMessage('Saved Successfully!')
      setMessageType('info')
      setShowFormId("")
      setNewPlaylist(prev => ({
        ...prev,
        playlist_name: "",
      }))
    })
    setIsModalOpen(true)
  }

  const handleShowTracks = (playlistId: string) => {
    addToHistory({ title: 'playlistList', path: `${pathname}?${searchParams.toString()}`})
    router.push(`/music/playlists/playlistTrackList?playlist_id=${playlistId}`)
  }

  useEffect(() => {
    checkLogin()
    checkDataCount()
    loadData(searchParams.get('page') ? Number(searchParams.get('page')) : 1)
  }, [])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (active.id !== over?.id) {
      const oldIndex = playlists.findIndex(row => row.playlist_id === active.id)
      const newIndex = playlists.findIndex(row => row.playlist_id === over?.id)
      if (playlists[oldIndex].parent_playlist_id === playlists[newIndex].parent_playlist_id) {
        const minIndex = oldIndex < newIndex ? oldIndex : newIndex
        const maxIndex = oldIndex < newIndex ? newIndex : oldIndex
        const newDispOrder = playlists.at(minIndex)?.disp_order ?? 0
        const newPlaylists = arrayMove(playlists, oldIndex, newIndex)

        const reordered = newPlaylists.map((row, index) => {
          return {
            ...row,
            disp_order: index >= minIndex && index <= maxIndex ? newDispOrder + (index - minIndex) : row.disp_order
          }
        })
        setPlaylists(reordered)
        await Promise.all(
          reordered.filter((row, index) => index >= minIndex && index <= maxIndex).
              map(row => updatePlaylist(row))
        )
      }
    }
  }

  return (
    <div className="root-panel">
      <MessageBanner
          message={message}
          type={messageType}
          errors={errors}
          onClose={() => setMessage('')} />
      <div className="header-row">
        <Breadcrumb />
        <HelpButton screenName="Playlists List" />
      </div>
      <h2 className="header-title">Playlists</h2>
      <div className="div-input-row">
        <label htmlFor="artist_name" className="input-label">
          Artist Name
        </label>
        <input type="text"
            id="artist_name"
            name="artist_name"
            value={condition.artist_name ?? ""}
            className="w-full sm:w-160"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch()
            }}
            onChange={handleChangeCondition} />
      </div>
      <div className="div-input-row">
        <label htmlFor="track_name" className="input-label">
          Track Name
        </label>
        <input type="text"
            id="track_name"
            name="track_name"
            value={condition.track_name ?? ""}
            className="w-full sm:w-160"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch()
            }}
            onChange={handleChangeCondition} />
      </div>
      <div className="div-row-right">
        <button className="button-search"
            onClick={handleSearch}>
          <Search size={16} />
        </button>
      </div>
      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
            items={playlists.map(row => row.playlist_id ?? "")}
            strategy={verticalListSortingStrategy}>
          <table>
            <thead>
              <tr>
                <th>Playlist Name</th>
                <th></th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {playlists.map(playlist => (
                <SortableRow
                    key={playlist.playlist_id}
                    playlist={playlist} 
                    onShowTracks={playlist_id => handleShowTracks(playlist_id)}
                    onPlus={playlist_id => handleShowTracks(playlist_id)} />
              ))}
              <tr>
                <td>
                  <input type="text"
                      name="playlist_name"
                      value={newPlaylist.playlist_name ?? ""}
                      onChange={handleChange} />
                </td>
                <td>
                  <button
                      className="button-page"
                      onClick={() => handleSave("", newPlaylist.playlist_name ?? "", playlists.at(-1)?.disp_order ?? 0)}>
                    <Plus className='w-5 h-5' />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </SortableContext>
      </DndContext>
      <div className="flex justify-center">
        {Array.from({ length: totalPage }, (_, i) => (
          i === (currentPageNo - 1) ? (
            <button key={i} className="border border-blue-300 w-10 text-center cursor-pointer font-bold bg-blue-50">
              {i + 1}
            </button>
          ) : 
          i === 0 || ((currentPageNo - 4) < i && i < (currentPageNo + 2)) || (i === totalPage - 1) ? (
            <button key={i} className="border border-gray-200 w-10 text-center cursor-pointer"
                onClick={() => handleSelectPage(i + 1)}>
              {i + 1}
            </button>
          ) : 
          (i === 1 && i <= (currentPageNo - 4)) || (i === currentPageNo + 2 && (currentPageNo + 2) <= i) ? (
            <button key={i} className="border border-gray-200 w-10 text-center cursor-pointer">
              ...
            </button>
          ) : null
        ))}
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(true)}>
              <ArrowLeft size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal />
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
  playlist: PlaylistView
  onShowTracks: (playlist_id: string) => void
  onPlus: (playlist_id: string) => void
}

const SortableRow = ({ playlist, onShowTracks, onPlus }: Props) => {

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: playlist.playlist_id ?? '',
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <tr className="leading-none"
        ref={setNodeRef}
        style={style}>
      <td>
        {playlist.parent_playlist_id && (
          <span>&nbsp;&nbsp;</span>
        )}
        <button
            className="button-link"
            onClick={() => onShowTracks(playlist.playlist_id ?? '')}>
          {ellipsis(playlist.playlist_name, 24)}
        </button>
      </td>
      <td className="w-8">
        {!playlist.parent_playlist_id && (
          <button
              className="button-page"
              onClick={() => onPlus(playlist.playlist_id ?? '')} >
            <ListPlus className="w-4 h-4" />
          </button>
        )}
      </td>
      <td style={{ cursor: "grab" }}>
        <span {...attributes} {...listeners}>
          <Menu size={16} />
        </span>
      </td>
    </tr>
  )
}
