import fs from 'fs';
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(96);
Config.setOverwriteOutput(true);

// Cross-platform browser detection:
// - On macOS: reuse local Google Chrome if present
// - On Windows / Linux: let Remotion auto-use its optimized Chrome Headless Shell (supports GPU/ANGLE!)
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.platform === 'darwin' && fs.existsSync(macChrome)) {
  Config.setBrowserExecutable(macChrome);
}
