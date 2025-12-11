// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// Optional master contract to reference other contracts
contract SmartCityHealthcare {
    address public identityRegistry;
    address public ehr;
    address public prescription;
    address public iot;
    address public emergency;

    constructor(address _identity, address _ehr, address _prescription, address _iot, address _emergency) {
        identityRegistry = _identity;
        ehr = _ehr;
        prescription = _prescription;
        iot = _iot;
        emergency = _emergency;
    }
}
