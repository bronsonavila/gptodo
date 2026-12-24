# GPToDo

Turns a photo of a list into a checklist.

**[gptodo.app](https://gptodo.app)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/demo/dark.webp">
  <img alt="A photo of a handwritten list turning into a checklist" src="./assets/demo/light.webp">
</picture>

## What it does

- Reads handwritten and typed lists, including headings and sub-items.
- Groups longer lists by category, or keeps them in the original order.
- Checks off items that are already crossed out.
- Moves checked items to the bottom.
- Saves the checklist in your browser.

## How it works

It's a React and TypeScript app built with Rsbuild and hosted on Netlify. A Supabase Edge Function sends your photo to Google Gemini, which reads the list.
