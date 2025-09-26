import React from 'react'
import { Button } from './ui/button'
import { processSimulation } from '@/lib/actions/dwolla.actions'

const SimulateSandbox = () => {
    return (
        <Button className="bg-bank-gradient" onClick={() => processSimulation()}>
            Simulate Sandbox
        </Button >
    )
}

export default SimulateSandbox