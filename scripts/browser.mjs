import {chromium} from 'playwright-core';
import {existsSync} from 'node:fs';
export async function browser(){const paths=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].filter(Boolean);return chromium.launch({executablePath:paths.find(existsSync),headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})}
