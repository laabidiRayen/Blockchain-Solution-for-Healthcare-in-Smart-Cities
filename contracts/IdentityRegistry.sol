// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract IdentityRegistry {
    struct Identity {
        address account;
        string name;
        string role; // patient, doctor, hospital, pharmacy, emergency, iot
        bool exists;
    }

    mapping(address => Identity) public identities;

    event IdentityRegistered(address indexed account, string name, string role);

    function registerIdentity(address _account, string calldata _name, string calldata _role) external {
        require(!identities[_account].exists, "Identity exists");
        identities[_account] = Identity({account: _account, name: _name, role: _role, exists: true});
        emit IdentityRegistered(_account, _name, _role);
    }

    function getIdentity(address _account) external view returns (Identity memory) {
        return identities[_account];
    }
}
