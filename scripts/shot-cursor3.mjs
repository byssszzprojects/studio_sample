import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const dir = path.join(process.cwd(), 'screenshots', 'cursor')
const sheet2 = fs.readFileSync(path.join(dir, 'samples2.html'), 'utf8')
const photo = sheet2.match(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/)[0]

const tpl = fs.readFileSync(path.join(dir, 'samples3.template.html'), 'utf8')
const html = tpl.split('__PHOTO__').join(photo)

const target = path.join(dir, 'samples3.html')
fs.writeFileSync(target, html)
console.log('wrote samples3.html', (html.length / 1024).toFixed(0) + 'KB')

const url = 'file://' + target.replace(/\\/g, '/')
const browser = await chromium.launch()

const page = await browser.newPage({ viewport: { width: 1290, height: 1100 }, deviceScaleFactor: 2 })
await page.goto(url)
await page.waitForTimeout(600)
await page.screenshot({ path: path.join(dir, 'samples3.png'), fullPage: true })
console.log('shot samples3.png')

const detail = await browser.newPage({ viewport: { width: 1290, height: 1100 }, deviceScaleFactor: 3 })
await detail.goto(url)
await detail.waitForTimeout(600)
await detail.locator('#row-m').screenshot({ path: path.join(dir, 'samples3-detail.png') })
console.log('shot samples3-detail.png')

await browser.close()
