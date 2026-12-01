'use client'

import { Suspense, useEffect, useState } from 'react'
import { ArrowLeft, Check, Menu, Plus } from 'lucide-react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'

import { fetchCodeNames, fetchCodes, insertCode, mergeCodes } from '@/actions/master/master-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import ConfirmModal from '@/components/ConfirmModal'
import HiddenPanel from '@/components/HiddenPanel'
import { useHistory } from '@/contexts/HistoryContext'
import MessageBanner from '@/components/MessageBanner'
import { ToggleButton } from '@/components/ToggleButton'
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { useConfirmModal } from '@/contexts/ConfirmModalContext'
import { useMessage } from '@/contexts/MessageContext'
import { checkUser } from '@/contexts/RooterContext'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CodeView, initialCode, TaskTypeView, initialTaskType } from '@/types/master/master-types'
import { formatDateTime } from '@/utils/dateFormat'
import { useCustomBack } from '@/utils/navigationUtils'
import { ellipsis, isEllipsed } from '@/utils/viewUtils'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading release list...</div>}>
      <MasterList />
    </Suspense>
  )
}
export default Page

const MasterList = () => {

  const { setIsModalOpen, setModalMessage, setConfirmHandler } = useConfirmModal()
  const { handleBack } = useCustomBack()
  const { message, setMessage, messageType, setMessageType, errors, setErrors } = useMessage()

  const [selectedCode, setSelectedCode] = useState<string>('')
  const [codeNames, setCodeNames] = useState<string[]>([])
  const [codes, setCodes] = useState<CodeView[]>([])
  const [newCode, setNewCode] = useState<CodeView>(initialCode)
  const [taskTypes, setTaskTypes] = useState<TaskTypeView[]>([])
  const [newTaskType, setNewTaskType] = useState<TaskTypeView>(initialTaskType)

  const checkLogin = async () => {
    await checkUser()
  }

  const loadCodeNames = async () => {
    const result = await fetchCodeNames()
    setCodeNames(result)
  }
  const loadData = async (codeName: string) => {
    const fetchData = await fetchCodes(codeName)
    setCodes(fetchData)
  }
  const handleSelectCode = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value
    setSelectedCode(value)
    await loadData(value)
  }
  const handleChange = (codeKey: string, name: string, value: string) => {
    setCodes(prev =>
      prev.map(row =>
        row.code_key === codeKey ? {
          ...row,
          [name]: value,
          edited: 'u'
        } : row
      )
    )
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (active.id !== over?.id) {
      const oldIndex = codes.findIndex(row => row.code_key === active.id)
      const newIndex = codes.findIndex(row => row.code_key === over?.id)
      const newCodes = arrayMove(codes, oldIndex, newIndex)

      const reordered = newCodes.map((code, index) => {
        const newCodeOrder = Number(index) + 1
        return {
          ...code,
          code_order: newCodeOrder,
          edited: code.code_order !== newCodeOrder ? 'u' : code.edited
        }
      })
      setCodes(reordered)
    }
  }

  const handleChangeNew = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { type, name, value } = event.target
    setNewCode(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }))
  }

  const handlePlus = async () => {
    setCodes(prev => 
      [...prev, {
        ...newCode,
        code_name: selectedCode,
        edited: 'i'
      }]
    )
    setNewCode(initialCode)
  }

  const handleSave = async () => {
    setModalMessage('Do you want to continue with this registration?')
    setConfirmHandler(async () => {
      const result = await mergeCodes(codes)
      setCodes(result)
      setMessage('Saved Successfully!')
      setMessageType('info')
    })
    setIsModalOpen(true)
  }

  useEffect(() => {
    checkLogin()
    loadCodeNames()
  }, [])

  return (
    <div className="root-panel">
      <MessageBanner
          message={message}
          type={messageType}
          errors={errors}
          onClose={() => setMessage('')} />
      <Breadcrumb />
      <h2 className="header-title">Master List</h2>
      <div className="div-input-row">
        <span>
          <select
              id="code_names"
              name="code_names"
              className="w-48"
              value={selectedCode}
              onChange={handleSelectCode}>
            <option key="" value=""></option>
            {codeNames.map(row => (
              <option key={row} value={row}>{row}</option>
            ))}
          </select>
        </span>
      </div>
      <div className="border-t divide-y w-168">
        <div className="div-row-flexible items-center py-1 bg-blue-100 font-bold">
          <span className="w-16">Code</span>
          <span className="w-64">Value</span>
          <span className="w-32">Short</span>
          <span className="w-16">Order</span>
          <span className="w-4">Delete</span>
          <span className="w-4"></span>
        </div>
        <DndContext onDragEnd={handleDragEnd}>
          <SortableContext
              items={codes.map(code => code.code_key ?? "")}>
            {codes.map(code => (
              <SortableRow
                  key={code.code_key}
                  code={code}
                  onChangeValue={handleChange} />
            ))}
          </SortableContext>
        </DndContext>
        {selectedCode ? (
          <div className="div-rows-flexible">
            <div className="div-row-flexible">
              <span className="w-16">
                <input type="text"
                    id="code_key"
                    name="code_key"
                    className="w-full"
                    value={newCode.code_key ?? ""}
                    onChange={handleChangeNew} />
              </span>
              <span className="w-64">
                <input type="text"
                    id="code_value"
                    name="code_value"
                    className="w-full"
                    value={newCode.code_value ?? ""}
                    onChange={handleChangeNew} />
              </span>
              <span className="w-32">
                <input type="text"
                    id="code_value_short"
                    name="code_value_short"
                    className="w-full"
                    value={newCode.code_value_short ?? ""}
                    onChange={handleChangeNew} />
              </span>
              <span className="w-16">
                <input type="text"
                    id="code_order"
                    name="code_order"
                    className="w-full numeric-field"
                    value={newCode.code_order ?? ""}
                    onChange={handleChangeNew} />
              </span>
              <span className="w-12" />
              <span className="w-16 flex justify-center">
                {newCode.code_key ? (
                  <button className="bg-blue-600 text-white flex items-center justify-center rounded-sm w-8 h-6">
                    <Plus className="h-4 w-4"
                        onClick={handlePlus} />
                  </button>
                ) : null}
              </span>
            </div>
          </div>
        ) : null}
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(false)}>
              <ArrowLeft size={16} />
            </button>
          </div>
          <div className="footer-right">
            <button className="button-save"
                onClick={handleSave}>
              <Check size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal />
    </div>
  )
}

type SortableRowProps = {
  code: CodeView
  onChangeValue: (codeKey: string, name: string, value: string) => void
}
const SortableRow = ({ code, onChangeValue }: SortableRowProps) => {

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: code.code_key ?? '',
  })
  
  const handleChange = (codeKey: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const { type, name, value, checked } = event.target
    onChangeValue(codeKey, name, (type === 'checkbox' ? (checked ? '1' : null) : value) ?? '')
  }

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div key={code.code_key}
        className="div-rows-flexible">
      <div className="div-row-flexible"
          ref={setNodeRef}
          style={style}>
        <span className="w-16">{code.code_key}</span>
        <span className="w-64">
          <input type="text"
              id="code_value"
              name="code_value"
              className="w-full"
              value={code.code_value ?? ""}
              onChange={(event) => handleChange(code.code_key ?? "", event)} />
        </span>
        <span className="w-32">
          <input type="text"
              id="code_value_short"
              name="code_value_short"
              className="w-full"
              value={code.code_value_short ?? ""}
              onChange={(event) => handleChange(code.code_key ?? "", event)} />
        </span>
        <span className="w-16 numeric-field">{code.code_order}</span>
        <span className="w-16 flex justify-center">
          <label className="input-check-label">
            <input type="checkbox"
                name="deleted"
                checked={code.deleted ? true : false}
                onChange={(event) => handleChange(code.code_key ?? "", event)} />
          </label>
        </span>
        <span className="w-4" style={{ cursor: "grab" }}>
          <span {...attributes} {...listeners}>
            <Menu  className="w-4 h-4" />
          </span>
        </span>
      </div>
    </div>
  )
}