import path from 'node:path';

/**
 * The checks the pre-commit hook runs on the staged files.
 *
 * Jest finds the tests of a changed file through its imports. A component's
 * JavaScript doesn't import its template or style sheet, so a staged .html or
 * .css file is passed on as the component's .js file to run that component's
 * tests.
 */
function relatedTestSource(file) {
  const segments = file.split(path.sep);
  const lwc = segments.lastIndexOf('lwc');
  if (path.extname(file) === '.js' || lwc === -1 || lwc + 1 >= segments.length - 1) {
    return file;
  }
  const component = segments[lwc + 1];
  return [...segments.slice(0, lwc + 2), `${component}.js`].join(path.sep);
}

export default {
  '**/*.{cls,cmp,component,css,html,js,json,md,page,trigger,xml,yaml,yml}': 'prettier --write --check',
  '{**/lwc/**,force-app/test/**}/*.js': 'eslint',
  '**/lwc/**/*.{css,html,js}': (files) => {
    const sources = [...new Set(files.map(relatedTestSource))].map((file) => JSON.stringify(file));
    return `sfdx-lwc-jest -- --passWithNoTests --findRelatedTests ${sources.join(' ')}`;
  }
};
