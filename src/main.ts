import Phaser from 'phaser'
import './style.css'

type Direction = 'up' | 'down' | 'left' | 'right'

interface RoomObject {
  id: string
  title: string
  text: string
  x: number
  y: number
}

const roomObjects: RoomObject[] = [
  { id: 'computer', title: 'Mesa de desenvolvimento', text: 'Felipe trabalha com desenvolvimento Full Stack, conectando interfaces, APIs, regras de negocio e persistencia de dados.', x: 170, y: 170 },
  { id: 'guitar', title: 'Guitarra', text: 'Rock, riffs e musica fazem parte da rotina criativa. O som ajuda a transformar uma pausa em novas ideias.', x: 660, y: 170 },
  { id: 'games', title: 'Videogames', text: 'Jogos fazem parte dos interesses de Felipe, especialmente por suas mecanicas, narrativa e possibilidades interativas.', x: 660, y: 470 },
  { id: 'books', title: 'Estante de estudos', text: 'Aprendizado continuo acompanha a carreira: cursos, formacao, pratica e exploracao constante de novas ferramentas.', x: 170, y: 470 },
] 

class BedroomScene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private keys!: Record<'W' | 'A' | 'S' | 'D' | 'E', Phaser.Input.Keyboard.Key>
  private nearbyObject: RoomObject | null = null
  private dialogOpen = false
  private touchDirection: Direction | null = null
  private prompt!: HTMLDivElement
  private dialog!: HTMLDivElement

  constructor() { super('Bedroom') }

  create() {
    this.prompt = document.querySelector<HTMLDivElement>('#interaction-prompt')!
    this.dialog = document.querySelector<HTMLDivElement>('#dialog')!
    this.createPixelTextures()
    this.drawRoom()

    this.player = this.physics.add.sprite(420, 340, 'player-down').setDepth(20)
    this.player.setCollideWorldBounds(true)
    this.player.body.setSize(18, 12).setOffset(7, 20)

    this.cursors = this.input.keyboard!.createCursorKeys()
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,E') as typeof this.keys
    this.keys.E.on('down', () => this.interact())
    this.input.keyboard!.on('keydown-ESC', () => this.closeDialog())

    const obstacles = this.physics.add.staticGroup()
    const furniture = [
      { x: 170, y: 170, w: 180, h: 76, texture: 'desk' },
      { x: 660, y: 170, w: 128, h: 72, texture: 'furniture' },
      { x: 660, y: 470, w: 150, h: 82, texture: 'furniture' },
      { x: 170, y: 470, w: 116, h: 94, texture: 'bookshelf' },
      { x: 420, y: 150, w: 150, h: 56, texture: 'bed' },
    ]
    furniture.forEach((item) => {
      const object = obstacles.create(item.x, item.y, item.texture) as Phaser.Physics.Arcade.Image
      object.setDisplaySize(item.w, item.h).refreshBody()
    })
    const walls = this.physics.add.staticGroup()
    ;[
      [420, 62, 760, 24],
      [420, 578, 760, 24],
      [62, 320, 24, 540],
      [778, 320, 24, 540],
    ].forEach(([x, y, width, height]) => {
      const wall = walls.create(x, y, '__WHITE') as Phaser.Physics.Arcade.Image
      wall.setVisible(false).setDisplaySize(width, height).refreshBody()
    })
    this.physics.add.collider(this.player, obstacles)
    this.physics.add.collider(this.player, walls)

    document.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach((button) => {
      const direction = button.dataset.direction as Direction
      const stop = () => {
        if (this.touchDirection === direction) this.touchDirection = null
      }
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault()
        this.touchDirection = direction
      })
      button.addEventListener('pointerup', stop)
      button.addEventListener('pointercancel', stop)
      button.addEventListener('pointerleave', stop)
    })
    document.querySelector<HTMLButtonElement>('#mobile-interact')!.addEventListener('pointerdown', () => this.interact())
  }

  private createPixelTextures() {
    const graphics = this.add.graphics()
    const playerFrames = ['player-up', 'player-down', 'player-left', 'player-right']
    playerFrames.forEach((key) => {
      graphics.fillStyle(0x9277ff).fillRect(7, 6, 18, 9)
      graphics.fillStyle(0xd99a76).fillRect(9, 15, 14, 9)
      graphics.fillStyle(0x171522).fillRect(7, 24, 18, 8)
      graphics.fillStyle(0x48dfd0).fillRect(11, 26, 10, 3)
      graphics.generateTexture(key, 32, 32)
      graphics.clear()
    })
    const furnitureTextures = [
      ['desk', 0x75533f], ['furniture', 0x553c58], ['bookshelf', 0x8b6548], ['bed', 0x5f557d],
    ] as const
    furnitureTextures.forEach(([key, color]) => {
      graphics.fillStyle(color).fillRect(0, 0, 32, 32)
      graphics.fillStyle(0xd2a96b).fillRect(2, 2, 28, 4)
      graphics.generateTexture(key, 32, 32)
      graphics.clear()
    })
  }

  private drawRoom() {
    this.cameras.main.setBackgroundColor('#181827')
    this.add.rectangle(420, 320, 760, 560, 0x8d6248).setDepth(-10)
    this.add.rectangle(420, 320, 720, 520, 0xa87955).setDepth(-9)
    for (let x = 60; x < 780; x += 40) {
      this.add.line(0, 0, x, 80, x, 560, 0x76503c, 0.35).setOrigin(0).setDepth(-8)
    }
    for (let y = 80; y < 560; y += 40) {
      this.add.line(0, 0, 60, y, 780, y, 0x76503c, 0.35).setOrigin(0).setDepth(-8)
    }
  }

  update() {
    if (this.dialogOpen) {
      this.player.setVelocity(0)
      return
    }
    let x = 0
    let y = 0
    if (this.cursors.left.isDown || this.keys.A.isDown || this.touchDirection === 'left') x = -1
    if (this.cursors.right.isDown || this.keys.D.isDown || this.touchDirection === 'right') x = 1
    if (this.cursors.up.isDown || this.keys.W.isDown || this.touchDirection === 'up') y = -1
    if (this.cursors.down.isDown || this.keys.S.isDown || this.touchDirection === 'down') y = 1
    if (x !== 0 || y !== 0) {
      const length = Math.hypot(x, y)
      this.player.setVelocity((x / length) * 150, (y / length) * 150)
      if (y < 0) this.player.setTexture('player-up')
      else if (y > 0) this.player.setTexture('player-down')
      else if (x < 0) this.player.setTexture('player-left')
      else if (x > 0) this.player.setTexture('player-right')
    } else {
      this.player.setVelocity(0)
    }

    let nearbyObject: RoomObject | null = null
    let nearestDistance = 92
    for (const object of roomObjects) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, object.x, object.y)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearbyObject = object
      }
    }
    this.nearbyObject = nearbyObject
    if (nearbyObject) {
      this.prompt.textContent = `E - ${nearbyObject.title}`
      this.prompt.classList.add('is-visible')
    } else {
      this.prompt.classList.remove('is-visible')
    }
  }

  private interact() {
    const object = this.nearbyObject
    if (this.dialogOpen || !object) return
    this.dialogOpen = true
    this.dialog.innerHTML = `<span class="dialog-eyebrow">FELIPE'S PIXEL ROOM</span><h2>${object.title}</h2><p>${object.text}</p><button type="button" id="dialog-close">Continuar explorando</button>`
    this.dialog.classList.add('is-open')
    document.querySelector<HTMLButtonElement>('#dialog-close')?.addEventListener('click', () => this.closeDialog())
  }

  private closeDialog() {
    if (!this.dialogOpen) return
    this.dialogOpen = false
    this.dialog.classList.remove('is-open')
  }
}

const startScreen = document.querySelector<HTMLDivElement>('#start-screen')!
const gameShell = document.querySelector<HTMLDivElement>('#game-shell')!
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!
const app = document.querySelector<HTMLDivElement>('#app')!

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: app,
  width: 840,
  height: 640,
  pixelArt: true,
  roundPixels: true,
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [BedroomScene],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
}

startButton.addEventListener('click', () => {
  startScreen.classList.add('is-hidden')
  gameShell.classList.add('is-visible')
  new Phaser.Game(config)
})
