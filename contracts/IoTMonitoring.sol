// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract IoTMonitoring {
    struct DataPoint {
        uint256 id;
        address device;
        string dataHash; // pointer to data stream
        uint256 timestamp;
    }

    uint256 public nextId = 1;
    mapping(uint256 => DataPoint) public datapoints;
    mapping(address => uint256[]) public deviceData;

    event DataSubmitted(uint256 indexed id, address indexed device);

    function submitData(string calldata _dataHash) external returns (uint256) {
        uint256 id = nextId++;
        datapoints[id] = DataPoint({id:id, device: msg.sender, dataHash: _dataHash, timestamp: block.timestamp});
        deviceData[msg.sender].push(id);
        emit DataSubmitted(id, msg.sender);
        return id;
    }
}
