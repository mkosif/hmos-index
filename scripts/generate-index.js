const fs = require('fs');
const https = require('https');
const path = require('path');

const ORG = 'Explore-In-HMOS-Wearable';

async function fetchRepos(org) {
  let repos = [];
  let page = 1;
  while (true) {
    const data = await new Promise((resolve, reject) => {
      https.get(`https://api.github.com/orgs/${org}/repos?per_page=100&page=${page}`, {
        headers: { 'User-Agent': 'Node.js' }
      }, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`Failed to fetch repos: ${res.statusCode} ${res.statusMessage}`));
          return;
        }
        let body = '';
        res.on('data', (chunk) => body += chunk);
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(e);
          }
        });
      }).on('error', reject);
    });
    if (!Array.isArray(data) || data.length === 0) break;
    repos = repos.concat(data);
    page++;
  }
  return repos;
}

function formatTitle(name) {
  return name.split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function run() {
  console.log(`Fetching repositories for ${ORG}...`);
  const repos = await fetchRepos(ORG);
  console.log(`Found ${repos.length} repositories.`);

  const samples = [];
  const howTo = [];
  const sportwatch = [];
  const sportwatchHowTo = [];

  repos.forEach(repo => {
    if (repo.name === 'hmos-index' || repo.name === 'adapter-project' || repo.name === 'mockup-generator') return;

    const entry = {
      name: formatTitle(repo.name),
      url: repo.html_url
    };

    if (repo.name.startsWith('sportwatch-how-to')) {
      sportwatchHowTo.push(entry);
    } else if (repo.name.startsWith('sportwatch-')) {
      sportwatch.push(entry);
    } else if (repo.name.startsWith('how-to-')) {
      howTo.push(entry);
    } else {
      samples.push(entry);
    }
  });

  const sortFn = (a, b) => a.name.localeCompare(b.name);
  samples.sort(sortFn);
  howTo.sort(sortFn);
  sportwatch.sort(sortFn);
  sportwatchHowTo.sort(sortFn);

  const renderTable = (list) => {
    let table = '| Project Name | Repository Link |\n|--------------|-----------------|\n';
    list.forEach(item => {
      table += `| ${item.name} | [${item.url}](${item.url}) |\n`;
    });
    return table;
  };

  const readmeContent = `# Explore-In-HMOS-Wearable Projects Index

Welcome to the **HMOS Wearable Projects Index**!
Here you can find links to all shared projects for HarmonyOS wearable development.

**Have feedback?** Join our short survey: [Give Feedback](https://www.surveymonkey.com/r/w5xnppk)

---
<br>

<p align="center">
  <a href="https://github.com/Explore-In-HMOS-Wearable/adapter-project">
    <img alt="Adapter Project"
         src="https://img.shields.io/badge/Adapter%20Project-Quick%20Integration-0A84FF?style=for-the-badge&logo=harmonyos">
  </a>
  &nbsp; &nbsp;
  <a href="https://explore-in-hmos-wearable.github.io/mockup-generator/">
    <img alt="Mockup Generator"
         src="https://img.shields.io/badge/Mockup%20Generator-Tool-FF5500?style=for-the-badge&logo=harmonyos">
  </a>
</p>

---

## ⌚ Sample Applications

${renderTable(samples)}
---

## 🛠️ How-To Projects

${renderTable(howTo)}
---

## ⌚ Sportwatch Applications

${renderTable(sportwatch)}
---

## 🛠️ Spotwatch How-To Projects

${renderTable(sportwatchHowTo)}
`;

  fs.writeFileSync(path.join(__dirname, '..', 'README.md'), readmeContent);
  console.log('README.md updated successfully!');
}

run().catch(console.error);
