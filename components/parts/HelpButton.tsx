'use client'

import React from 'react'
import { useEffect, useState } from 'react'
import { Check, CircleQuestionMark } from 'lucide-react'

import { fetchHelp, mergeHelp } from '@/actions/information/help-action'
import Modal from '@/components/Modal'
import { HelpView, initialHelp } from '@/types/information/help-types'

export const HelpButton = ({ screenName }: { screenName: string }) => {

  const [showForm, setShowForm] = useState(false)

  return (
    <>
      <div>
        <button className="button-link"
            onClick={() => setShowForm(true)}>
          <CircleQuestionMark size={20} />
        </button>
      </div>
      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <HelpForm
              screenName={screenName} />
        </Modal>
      )}
    </>
  )
}

function HelpForm({ screenName }: { screenName: string }) {

  const [help, setHelp] = useState<HelpView>(initialHelp)

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setHelp({
      ...help,
      screen_name: screenName,
      help_text: event.target.value
    })
  }

  const handleSave = async () => {
    await mergeHelp(help)
  }

  const loadData = async () => {
    const fetchData = await fetchHelp(screenName)
    if (fetchData) setHelp(fetchData)
  }

  useEffect(() => {
    loadData()
  }, [])

  return (
    <div className="w-80 md:w-168">
      <div className="div-row-left">
        <textarea id="track_comment"
            name="track_comment"
            rows={6}
            value={help.help_text ?? ""}
            onChange={handleChange} />
      </div>
      <div className="flex justify-end items-center">
        <button className="button-save" onClick={handleSave}>
          <Check size={16}/>
        </button>
      </div>
    </div>
  )
}