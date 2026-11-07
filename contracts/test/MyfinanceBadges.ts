import { expect } from 'chai'
import { ethers } from 'hardhat'
import { parseCsv } from '../scripts/common'

const BASE = 'https://example.org/badges/'
const FOUNDER = 1
const FIRST = 2

async function deploy() {
  const [owner, ana, beto, extra] = await ethers.getSigners()
  const badges = await ethers.deployContract('MyfinanceBadges', [BASE])
  await badges.registerBadgeType(FOUNDER, 'founder')
  await badges.registerBadgeType(FIRST, 'primer-paso')
  return { badges, owner, ana, beto, extra }
}

describe('MyfinanceBadges', () => {
  describe('emisión', () => {
    it('el owner emite y la persona queda como dueña', async () => {
      const { badges, ana } = await deploy()
      await expect(badges.mint(ana.address, FOUNDER)).to.emit(badges, 'BadgeIssued')
      const id = await badges.tokenIdFor(ana.address, FOUNDER)
      expect(await badges.ownerOf(id)).to.equal(ana.address)
      expect(await badges.balanceOf(ana.address)).to.equal(1n)
      expect(await badges.hasBadge(ana.address, FOUNDER)).to.equal(true)
      expect(await badges.hasBadge(ana.address, FIRST)).to.equal(false)
    })

    it('una persona puede tener varios tipos distintos', async () => {
      const { badges, ana } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      await badges.mint(ana.address, FIRST)
      expect(await badges.balanceOf(ana.address)).to.equal(2n)
    })

    it('el mismo tipo a personas distintas tiene tokenId distinto', async () => {
      const { badges, ana, beto } = await deploy()
      expect(await badges.tokenIdFor(ana.address, FOUNDER)).to.not.equal(await badges.tokenIdFor(beto.address, FOUNDER))
    })

    it('rechaza emitir dos veces la misma insignia a la misma dirección', async () => {
      const { badges, ana } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      await expect(badges.mint(ana.address, FOUNDER)).to.be.revertedWithCustomError(badges, 'AlreadyIssued')
    })

    it('rechaza tipos no registrados y dirección cero', async () => {
      const { badges, ana } = await deploy()
      await expect(badges.mint(ana.address, 99)).to.be.revertedWithCustomError(badges, 'UnknownBadgeType')
      await expect(badges.mint(ethers.ZeroAddress, FOUNDER)).to.be.reverted
    })

    it('mintBatch emite varias y valida largos', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mintBatch([ana.address, beto.address], [FOUNDER, FIRST])
      expect(await badges.hasBadge(ana.address, FOUNDER)).to.equal(true)
      expect(await badges.hasBadge(beto.address, FIRST)).to.equal(true)
      await expect(badges.mintBatch([ana.address], [FOUNDER, FIRST])).to.be.revertedWithCustomError(badges, 'ArrayLengthMismatch')
    })

    it('mintBatch con un duplicado revierte todo el lote', async () => {
      const { badges, ana, beto } = await deploy()
      await expect(badges.mintBatch([beto.address, ana.address, ana.address], [FOUNDER, FOUNDER, FOUNDER])).to.be.revertedWithCustomError(badges, 'AlreadyIssued')
      expect(await badges.hasBadge(beto.address, FOUNDER)).to.equal(false)
    })

    it('no se pueden registrar tipos repetidos ni el tipo 0', async () => {
      const { badges } = await deploy()
      await expect(badges.registerBadgeType(FOUNDER, 'otra')).to.be.revertedWithCustomError(badges, 'AlreadyRegistered')
      await expect(badges.registerBadgeType(0, 'cero')).to.be.revertedWithCustomError(badges, 'ZeroBadgeType')
    })
  })

  describe('solo el owner', () => {
    it('otras cuentas no pueden emitir, registrar, revocar ni cambiar la URL', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mint(beto.address, FOUNDER)
      const asAna = badges.connect(ana)
      await expect(asAna.mint(ana.address, FOUNDER)).to.be.revertedWithCustomError(badges, 'OwnableUnauthorizedAccount')
      await expect(asAna.mintBatch([ana.address], [FOUNDER])).to.be.revertedWithCustomError(badges, 'OwnableUnauthorizedAccount')
      await expect(asAna.registerBadgeType(5, 'x')).to.be.revertedWithCustomError(badges, 'OwnableUnauthorizedAccount')
      await expect(asAna.revoke(beto.address, FOUNDER)).to.be.revertedWithCustomError(badges, 'OwnableUnauthorizedAccount')
      await expect(asAna.setBaseURI('https://x/')).to.be.revertedWithCustomError(badges, 'OwnableUnauthorizedAccount')
    })

    it('la propia persona tampoco puede auto-emitirse', async () => {
      const { badges, ana } = await deploy()
      await expect(badges.connect(ana).mint(ana.address, FIRST)).to.be.reverted
    })
  })

  describe('soulbound (sin transferencias)', () => {
    it('transferFrom y safeTransferFrom revierten, incluso del dueño', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      const id = await badges.tokenIdFor(ana.address, FOUNDER)
      await expect(badges.connect(ana).transferFrom(ana.address, beto.address, id)).to.be.revertedWithCustomError(badges, 'Soulbound')
      await expect(badges.connect(ana)['safeTransferFrom(address,address,uint256)'](ana.address, beto.address, id)).to.be.revertedWithCustomError(badges, 'Soulbound')
      expect(await badges.ownerOf(id)).to.equal(ana.address)
    })

    it('ni el owner del contrato puede mover la insignia de otra persona', async () => {
      const { badges, owner, ana, beto } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      const id = await badges.tokenIdFor(ana.address, FOUNDER)
      await expect(badges.connect(owner).transferFrom(ana.address, beto.address, id)).to.be.reverted
    })

    it('approve y setApprovalForAll revierten', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      const id = await badges.tokenIdFor(ana.address, FOUNDER)
      await expect(badges.connect(ana).approve(beto.address, id)).to.be.revertedWithCustomError(badges, 'Soulbound')
      await expect(badges.connect(ana).setApprovalForAll(beto.address, true)).to.be.revertedWithCustomError(badges, 'Soulbound')
    })

    it('cumple ERC-5192: locked = true e interfaz declarada', async () => {
      const { badges, ana } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      expect(await badges.locked(await badges.tokenIdFor(ana.address, FOUNDER))).to.equal(true)
      expect(await badges.supportsInterface('0xb45a3c0e')).to.equal(true)
      expect(await badges.supportsInterface('0x80ac58cd')).to.equal(true) // ERC-721
    })

    it('el contrato no acepta ETH', async () => {
      const { badges, ana } = await deploy()
      await expect(ana.sendTransaction({ to: await badges.getAddress(), value: 1n })).to.be.reverted
    })
  })

  describe('revocar (burn)', () => {
    it('el owner revoca y la insignia desaparece', async () => {
      const { badges, ana } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      const id = await badges.tokenIdFor(ana.address, FOUNDER)
      await expect(badges.revoke(ana.address, FOUNDER)).to.emit(badges, 'BadgeRevoked')
      expect(await badges.hasBadge(ana.address, FOUNDER)).to.equal(false)
      expect(await badges.balanceOf(ana.address)).to.equal(0n)
      await expect(badges.ownerOf(id)).to.be.revertedWithCustomError(badges, 'ERC721NonexistentToken')
    })

    it('revocar algo no emitido revierte', async () => {
      const { badges, ana } = await deploy()
      await expect(badges.revoke(ana.address, FOUNDER)).to.be.revertedWithCustomError(badges, 'NotIssued')
    })

    it('tras revocar por error se puede volver a emitir', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mint(beto.address, FOUNDER) // error: era para ana
      await badges.revoke(beto.address, FOUNDER)
      await badges.mint(ana.address, FOUNDER)
      expect(await badges.hasBadge(ana.address, FOUNDER)).to.equal(true)
      expect(await badges.hasBadge(beto.address, FOUNDER)).to.equal(false)
    })
  })

  describe('metadata (tokenURI)', () => {
    it('apunta a baseURI + tipo + .json (igual para todas las personas del mismo tipo)', async () => {
      const { badges, ana, beto } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      await badges.mint(beto.address, FOUNDER)
      await badges.mint(ana.address, FIRST)
      expect(await badges.tokenURI(await badges.tokenIdFor(ana.address, FOUNDER))).to.equal(`${BASE}1.json`)
      expect(await badges.tokenURI(await badges.tokenIdFor(beto.address, FOUNDER))).to.equal(`${BASE}1.json`)
      expect(await badges.tokenURI(await badges.tokenIdFor(ana.address, FIRST))).to.equal(`${BASE}2.json`)
    })

    it('el owner cambia la URL base; otros no', async () => {
      const { badges, ana } = await deploy()
      await badges.mint(ana.address, FOUNDER)
      await expect(badges.setBaseURI('ipfs://cid/')).to.emit(badges, 'BaseURIChanged')
      expect(await badges.tokenURI(await badges.tokenIdFor(ana.address, FOUNDER))).to.equal('ipfs://cid/1.json')
    })

    it('tokenURI de algo inexistente revierte', async () => {
      const { badges, ana } = await deploy()
      await expect(badges.tokenURI(await badges.tokenIdFor(ana.address, FOUNDER))).to.be.revertedWithCustomError(badges, 'ERC721NonexistentToken')
    })
  })

  describe('lector de CSV del script de lote', () => {
    const A = '0x000000000000000000000000000000000000dEaD'
    it('lee con encabezado, normaliza direcciones y mapea la insignia', () => {
      const rows = parseCsv(`direccion,insignia\n${A.toLowerCase()},founder\n${A}, primer-paso\n`)
      expect(rows).to.have.length(2)
      expect(rows[0].to).to.equal(A)
      expect(rows[1].badgeType).to.equal(2)
    })
    it('rechaza dirección inválida, insignia desconocida y repetidos', () => {
      expect(() => parseCsv('0x123,founder')).to.throw(/dirección inválida/)
      expect(() => parseCsv(`${A},inventada`)).to.throw(/desconocida/)
      expect(() => parseCsv(`${A},founder\n${A},founder`)).to.throw(/repetida/)
    })
  })
})
