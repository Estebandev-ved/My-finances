// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title MyfinanceBadges
/// @notice Insignias NO transferibles (soulbound) del piloto de Myfinance.
/// - Solo el owner (el equipo) emite y revoca.
/// - Un token por (direccion, tipo de insignia): tokenId = (tipo << 160) | direccion.
/// - On-chain solo hay direccion + tipo. Ningun dato personal.
/// - No custodia fondos ni acepta ETH.
contract MyfinanceBadges is ERC721, Ownable {
    using Strings for uint256;

    /// @dev ERC-5192 (soulbound): el token siempre esta bloqueado.
    event Locked(uint256 tokenId);
    event BadgeTypeRegistered(uint32 indexed badgeType, string slug);
    event BadgeIssued(address indexed to, uint32 indexed badgeType, uint256 tokenId);
    event BadgeRevoked(address indexed from, uint32 indexed badgeType, uint256 tokenId);
    event BaseURIChanged(string newBaseURI);

    error Soulbound();
    error UnknownBadgeType(uint32 badgeType);
    error AlreadyRegistered(uint32 badgeType);
    error AlreadyIssued(address to, uint32 badgeType);
    error NotIssued(address from, uint32 badgeType);
    error ZeroBadgeType();
    error ArrayLengthMismatch();

    string private _baseTokenURI;
    /// @notice tipo de insignia => slug (ej. "founder"). Texto publico y generico.
    mapping(uint32 => string) public badgeSlug;

    constructor(string memory baseURI_) ERC721("Myfinance Insignias", "MFB") Ownable(msg.sender) {
        _baseTokenURI = baseURI_;
    }

    // ───────── Tipos de insignia ─────────

    function registerBadgeType(uint32 badgeType, string calldata slug) external onlyOwner {
        if (badgeType == 0) revert ZeroBadgeType();
        if (bytes(badgeSlug[badgeType]).length != 0) revert AlreadyRegistered(badgeType);
        badgeSlug[badgeType] = slug;
        emit BadgeTypeRegistered(badgeType, slug);
    }

    // ───────── Emision y revocacion ─────────

    /// @notice tokenId determinista: no se puede tener dos del mismo tipo en la misma direccion.
    function tokenIdFor(address to, uint32 badgeType) public pure returns (uint256) {
        return (uint256(badgeType) << 160) | uint256(uint160(to));
    }

    function hasBadge(address who, uint32 badgeType) public view returns (bool) {
        return who != address(0) && _ownerOf(tokenIdFor(who, badgeType)) == who;
    }

    function mint(address to, uint32 badgeType) public onlyOwner {
        if (bytes(badgeSlug[badgeType]).length == 0) revert UnknownBadgeType(badgeType);
        uint256 id = tokenIdFor(to, badgeType);
        if (_ownerOf(id) != address(0)) revert AlreadyIssued(to, badgeType);
        _mint(to, id); // _mint (no _safeMint): no llama a contratos receptores
        emit Locked(id);
        emit BadgeIssued(to, badgeType, id);
    }

    function mintBatch(address[] calldata to, uint32[] calldata badgeTypes) external onlyOwner {
        if (to.length != badgeTypes.length) revert ArrayLengthMismatch();
        for (uint256 i = 0; i < to.length; i++) mint(to[i], badgeTypes[i]);
    }

    /// @notice Revoca (quema) una insignia emitida por error. Se puede volver a emitir despues.
    function revoke(address from, uint32 badgeType) external onlyOwner {
        uint256 id = tokenIdFor(from, badgeType);
        if (_ownerOf(id) == address(0)) revert NotIssued(from, badgeType);
        _burn(id);
        emit BadgeRevoked(from, badgeType, id);
    }

    // ───────── Metadata ─────────

    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
        emit BaseURIChanged(newBaseURI);
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    /// @notice Una metadata por TIPO de insignia: quienes tienen la misma insignia comparten JSON.
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return string.concat(_baseTokenURI, (tokenId >> 160).toString(), ".json");
    }

    // ───────── Soulbound ─────────

    /// @dev Solo se permite crear (from == 0) o quemar (to == 0).
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) revert Soulbound();
        return super._update(to, tokenId, auth);
    }

    function approve(address, uint256) public pure override {
        revert Soulbound();
    }

    function setApprovalForAll(address, bool) public pure override {
        revert Soulbound();
    }

    /// @notice ERC-5192
    function locked(uint256 tokenId) external view returns (bool) {
        _requireOwned(tokenId);
        return true;
    }

    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == 0xb45a3c0e || super.supportsInterface(interfaceId);
    }
}
