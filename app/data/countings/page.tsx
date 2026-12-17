'use client'

import { Fragment, Suspense, useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import { fetchCountings, test111 } from '@/actions/data/data-action'
import { Breadcrumb } from '@/components/Breadcrumb'
import { HelpButton } from '@/components/parts/HelpButton'
import { checkUser } from '@/contexts/RooterContext'
import { useCustomBack } from '@/utils/navigationUtils'
import type { CountingView } from '@/types/data/counting-types'

const Page = () => {
  return (
    <Suspense fallback={<div>Loading track from...</div>}>
      <Countings />
    </Suspense>
  )
}
export default Page

const Countings = () => {
  const { handleBack } = useCustomBack()
  const [countings, setCountings] = useState<CountingView[]>([])

  const checkLogin = async () => {
    await checkUser()
  }

  const loadData = async () => {
    const fetchData = await fetchCountings()
    setCountings(fetchData)
    await test111()
  }
  
  useEffect(() => {
    checkLogin()
    loadData()
  }, [])

  const formatNumber = (value: number | null): string => {
    return value?.toLocaleString('ja-JP') ?? ''
  }

  return (
    <div className="root-panel">
      <div className="header-row">
        <Breadcrumb />
        <HelpButton screenName="Countings" />
      </div>
      <h2 className="header-title">Countings</h2>
      <div>
        {countings.map((counting) => (
          <Fragment key={counting.counting_id}>
            <div className="div-input-row">
              <label htmlFor="track_name_0" className="input-label">{counting.counting_name}</label>
              <div className="w-36 numeric-field">
                <span className=" numeric-field">{formatNumber(counting.counting)}</span>
              </div>
            </div>
          </Fragment>
        ))}
      </div>
      <div className="footer-area">
        <div className="footer-area-sub">
          <div className="footer-left">
            <button className="button-back"
                onClick={() => handleBack(false)}>
              <ArrowLeft size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
