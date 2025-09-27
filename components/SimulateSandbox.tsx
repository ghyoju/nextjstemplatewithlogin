import React from 'react'
import { Button } from './ui/button'
import { processDwollaSimulation } from '@/lib/actions/dwolla.actions'

const SimulateSandbox = () => {


    return (
        <Button className="bg-bank-gradient" onClick={() => processDwollaSimulation()}>
            Simulate Sandbox
        </Button >
    )
}

export default SimulateSandbox