/** Where the source lives. Shown to visitors who aren't signed in to this instance. */
export const REPO_URL = "https://github.com/Akshats-git/os-organizer-app";

/** Set PUBLIC_DIRECTORY=off to put the org and program pages behind the login too. */
export const publicDirectoryEnabled = () => process.env.PUBLIC_DIRECTORY !== "off";
