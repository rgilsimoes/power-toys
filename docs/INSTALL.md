# Install Power Toys

Power Toys is an unofficial custom frontend for T3 Code Desktop, unaffiliated with T3 Tools, Inc. It was built from T3 Code commit `b5cff56b142c293773c1f131d432457871703b21`. Use a Desktop build and backend compatible with that revision.

1. Extract `power-toys-frontend.zip`.
2. In T3 Code Desktop, open **View → Use Custom Frontend…**.
3. Select the extracted `power-toys-frontend` folder containing `index.html`. Choose **Trust and Use** if you trust the source. Custom frontends run with the app’s permissions.
4. Type `/power-toys` in a thread composer to open the panel.

Keep the extracted folder in place while using the frontend. If the running Desktop version differs from the version Power Toys targets, or if Power Toys cannot read it, a startup warning shows the target and lets you restore the bundled frontend or continue with Power Toys. You can also switch back at any time using **View → Restore Bundled Frontend**.

To use the **Power Toys Agentic** dark theme, select it under **Settings → Appearance**. If you use the bundled T3 Code frontend, choose **Add theme** and import `themes/power-toys-agentic.json` from the extracted folder.

The build includes the upstream MIT license in `LICENSE.upstream` and dependency notices in `third-party-licenses.json`.
