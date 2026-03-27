import { useAccount } from "wagmi";
import { AccountInfo } from "./components/AccountInfo";
import { GuardianManager } from "./components/GuardianManager";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { RecoveryThreshold } from "./components/RecoveryThreshold";
import { InitiateRecovery } from "./components/InitiateRecovery";
import { PendingRecovery } from "./components/PendingRecovery";
import { ApproveRecovery } from "./components/ApproveRecovery";
import { CancelRecovery } from "./components/CancelRecovery";
import { ExecuteRecovery } from "./components/ExecuteRecovery";
import { SendTransaction } from "./components/SendTransaction";
import { SignAndVerify } from "./components/SignAndVerify";
import { useState } from "react";
import { usePendingRecovery } from "./hooks/usePendingRecovery";


export function App() {
  // Get connection and recovery info
  const { isConnected } = useAccount()
  const { exists, isActive } = usePendingRecovery()
  const hasActiveRecovery = exists && isActive

  // Read the initial tab from the URL or default to 'info'
  const [tab, setTab] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('tab') || 'info'
  })

  // Update the URL when the tab changes
  const setTabWithQuery = (newTab: string) => {
    setTab(newTab)
    const url = new URL(window.location.href)
    url.searchParams.set('tab', newTab)
    window.history.pushState({}, '', url)
  }

  const tabs = [
    { id: 'info', label: 'Info', content: <AccountInfo /> },
    {
      id: 'guardians',
      label: 'Guardians',
      content:
        (<>
          <GuardianManager />
          <RecoveryThreshold />
        </>)
    },
    {
      id: 'recovery',
      label: 'Recovery',
      content:
        (<>
          <InitiateRecovery />
          <PendingRecovery />
          <div className="flex gap-4 justify-center">
            <ApproveRecovery />
            <ExecuteRecovery />
            <CancelRecovery />
          </div>
        </>)
    },
    {
      id: 'wallet',
      label: 'Wallet',
      content:
        (<>
          <SendTransaction />
          <SignAndVerify />
        </>)
    }
  ]

  // Return UI for Recoverable Account Dashboard
  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <header className="flex justify-between items-center pb-4 border-b">
        <h1 className="mt-6 text-2x1 font-bold">Recoverable Account Dashboard</h1>
        <ConnectButton />
      </header>

      {isConnected ? (
        <>
          <div className="flex gap-2 border-b mb-4" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTabWithQuery(t.id)}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${tab === t.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                {t.label}
                {t.id === 'recovery' && hasActiveRecovery && (
                  <span className="ml-2 inline-block w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>
            ))}
          </div>
          <div>{tabs.find((t) => t.id === tab)?.content}</div>
        </>
      ) : (
        <p className="text-center">Please connect your wallet</p>
      )}
    </div>
  )
}