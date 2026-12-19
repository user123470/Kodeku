// Project templates for "New project…". Every file is created inside a new
// folder in the open workspace, with the build/dependency files each ecosystem
// expects. Commands in README files are meant to be run on a computer.
import { starterSwingForm, serializeForm, generateJava } from './swing.js';

const swingStarter = starterSwingForm();

export const TEMPLATES = [
  {
    id: 'html',
    name: 'HTML website',
    group: 'Web',
    desc: 'Responsive page with linked CSS and JavaScript',
    main: 'index.html',
    run: 'Open index.html in a browser, or serve this folder with\npython3 -m http.server 8000.',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My website</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <main class="page">
    <h1>Hello, Pocket Code!</h1>
    <p>Edit <code>index.html</code>, <code>css/style.css</code> and <code>js/script.js</code>.</p>
    <button id="greet">Click me</button>
    <p id="out" aria-live="polite"></p>
  </main>
  <script src="js/script.js"></script>
</body>
</html>
`,
      'css/style.css': `:root {
  color-scheme: light dark;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #1e1f22;
  color: #dfe1e5;
}

.page {
  width: min(640px, 90vw);
  padding: 32px;
  border: 1px solid #393b40;
  border-radius: 16px;
  background: #2b2d30;
}

h1 {
  margin-top: 0;
  font-size: 2rem;
}

code {
  color: #56a8f5;
}

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 8px;
  background: #548af7;
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

button:active {
  transform: translateY(1px);
}

#out {
  min-height: 1.5em;
  color: #6aab73;
}
`,
      'js/script.js': `const button = document.querySelector('#greet');
const out = document.querySelector('#out');

button.addEventListener('click', () => {
  out.textContent = 'Your website is working!';
});
`
    }
  },
  {
    id: 'node',
    name: 'Node.js app',
    group: 'Scripts',
    desc: 'Express server with dependencies in package.json',
    main: 'index.js',
    run: 'npm install\nnpm start\nThen open http://localhost:3000.',
    files: {
      'package.json': `{
  "name": "my-node-app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "index.js",
  "scripts": {
    "start": "node index.js"
  },
  "dependencies": {
    "express": "^4.21.2"
  }
}
`,
      'index.js': `import express from 'express';

const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('<h1>Hello from Express</h1>');
});

app.listen(port, () => {
  console.log('Server running at http://localhost:' + port);
});
`,
      '.gitignore': `node_modules/
.env
`
    }
  },
  {
    id: 'typescript',
    name: 'TypeScript app',
    group: 'Scripts',
    desc: 'Node project with tsconfig.json and TypeScript deps',
    main: 'src/index.ts',
    run: 'npm install\nnpm run build\nnpm start',
    files: {
      'package.json': `{
  "name": "my-typescript-app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "typescript": "^5.7.2"
  }
}
`,
      'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
`,
      'src/index.ts': `type User = {
  name: string;
  language: string;
};

const user: User = { name: 'Pocket Code', language: 'TypeScript' };

function greet(value: User): string {
  return 'Hello, ' + value.name + '! You are writing ' + value.language + '.';
}

console.log(greet(user));
`,
      '.gitignore': `node_modules/
dist/
`
    }
  },
  {
    id: 'python',
    name: 'Python app',
    group: 'Scripts',
    desc: 'main.py with a requirements.txt for dependencies',
    main: 'main.py',
    run: 'python3 main.py\n\nInstall dependencies with:\npip install -r requirements.txt',
    files: {
      'main.py': `from dataclasses import dataclass


@dataclass
class Project:
    name: str
    language: str


def greet(project: Project) -> str:
    return f"Hello from {project.name}! This is {project.language}."


def main() -> None:
    project = Project(name="Pocket Code", language="Python")
    print(greet(project))


if __name__ == "__main__":
    main()
`,
      'requirements.txt': `# Add dependencies here, one per line, then run:
# pip install -r requirements.txt
`
    }
  },
  {
    id: 'php',
    name: 'PHP app',
    group: 'Scripts',
    desc: 'index.php with Composer dependencies',
    main: 'index.php',
    run: 'php index.php\n\nInstall dependencies with:\ncomposer install',
    files: {
      'composer.json': `{
  "name": "example/my-project",
  "description": "A Pocket Code PHP project",
  "type": "project",
  "require": {
    "php": ">=8.2"
  }
}
`,
      'index.php': `<?php

declare(strict_types=1);

function greet(string $name): string
{
    return "Hello, " . $name . "!";
}

echo greet("Pocket Code") . PHP_EOL;
`
    }
  },
  {
    id: 'java',
    name: 'Java (Maven)',
    group: 'JVM',
    desc: 'pom.xml, Maven layout, JUnit test and Main.java',
    main: 'src/main/java/com/example/Main.java',
    run: 'mvn test\nmvn exec:java',
    files: {
      'pom.xml': `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <groupId>com.example</groupId>
  <artifactId>my-project</artifactId>
  <version>1.0.0</version>

  <properties>
    <maven.compiler.release>17</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.junit.jupiter</groupId>
      <artifactId>junit-jupiter</artifactId>
      <version>5.11.3</version>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-surefire-plugin</artifactId>
        <version>3.5.2</version>
      </plugin>
      <plugin>
        <groupId>org.codehaus.mojo</groupId>
        <artifactId>exec-maven-plugin</artifactId>
        <version>3.5.0</version>
        <configuration>
          <mainClass>com.example.Main</mainClass>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
`,
      'src/main/java/com/example/Main.java': `package com.example;

public class Main {
    public static void main(String[] args) {
        System.out.println(greet("Pocket Code"));
    }

    static String greet(String name) {
        return "Hello, " + name + "!";
    }
}
`,
      'src/test/java/com/example/MainTest.java': `package com.example;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class MainTest {
    @Test
    void greetsByName() {
        assertEquals("Hello, Pocket Code!", Main.greet("Pocket Code"));
    }
}
`
    }
  },
  {
    id: 'swing',
    name: 'Java Swing GUI',
    group: 'JVM',
    desc: 'Drag-and-drop form designer with live preview and Main.java',
    main: 'Main.form.json',
    run: 'javac Main.java\njava Main',
    files: {
      'Main.form.json': serializeForm(swingStarter),
      'Main.java': generateJava(swingStarter),
      'README.md': `# Java Swing GUI

A standard Java Swing window built with the Pocket Code form designer.

- \`Main.form.json\` is the form model. Edit it visually in Pocket Code with **Design UI** and try it with **Run**.
- \`Main.java\` is generated from the form with no external dependencies.

## Run on a computer

\`\`\`
javac Main.java
java Main
\`\`\`
`
    }
  },
  {
    id: 'kotlin',
    name: 'Kotlin (Gradle)',
    group: 'JVM',
    desc: 'Gradle Kotlin DSL, application plugin and Main.kt',
    main: 'src/main/kotlin/com/example/Main.kt',
    run: 'gradle test\ngradle run',
    files: {
      'settings.gradle.kts': `rootProject.name = "my-project"
`,
      'build.gradle.kts': `plugins {
    kotlin("jvm") version "2.1.0"
    application
}

group = "com.example"
version = "1.0.0"

repositories {
    mavenCentral()
}

dependencies {
    testImplementation(kotlin("test"))
}

application {
    mainClass.set("com.example.MainKt")
}

tasks.test {
    useJUnitPlatform()
}
`,
      'src/main/kotlin/com/example/Main.kt': `package com.example

fun greet(name: String): String = "Hello, " + name + "!"

fun main() {
    println(greet("Pocket Code"))
}
`
    }
  },
  {
    id: 'c',
    name: 'C app',
    group: 'Compiled',
    desc: 'main.c with a Makefile',
    main: 'main.c',
    run: 'make\n./app',
    files: {
      'main.c': `#include <stdio.h>

int main(void) {
    puts("Hello, Pocket Code!");
    return 0;
}
`,
      'Makefile': `CC ?= cc
CFLAGS ?= -std=c11 -Wall -Wextra -O2
TARGET := app

.PHONY: all clean

all: $(TARGET)

$(TARGET): main.c
\t$(CC) $(CFLAGS) main.c -o $(TARGET)

clean:
\trm -f $(TARGET)
`
    }
  },
  {
    id: 'cpp',
    name: 'C++ app',
    group: 'Compiled',
    desc: 'main.cpp with a Makefile',
    main: 'main.cpp',
    run: 'make\n./app',
    files: {
      'main.cpp': `#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "!";
}

int main() {
    std::cout << greet("Pocket Code") << '\\n';
    return 0;
}
`,
      'Makefile': `CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -O2
TARGET := app

.PHONY: all clean

all: $(TARGET)

$(TARGET): main.cpp
\t$(CXX) $(CXXFLAGS) main.cpp -o $(TARGET)

clean:
\trm -f $(TARGET)
`
    }
  },
  {
    id: 'csharp',
    name: 'C# app',
    group: 'Compiled',
    desc: 'Program.cs with a .NET project file',
    main: 'Program.cs',
    run: 'dotnet run',
    files: {
      'App.csproj': `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>
</Project>
`,
      'Program.cs': `var name = "Pocket Code";
Console.WriteLine(Greet(name));

static string Greet(string value) => "Hello, " + value + "!";
`
    }
  },
  {
    id: 'rust',
    name: 'Rust (Cargo)',
    group: 'Compiled',
    desc: 'Cargo.toml and src/main.rs',
    main: 'src/main.rs',
    run: 'cargo run',
    files: {
      'Cargo.toml': `[package]
name = "my-project"
version = "0.1.0"
edition = "2021"

[dependencies]
`,
      'src/main.rs': `fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}

fn main() {
    println!("{}", greet("Pocket Code"));
}
`
    }
  },
  {
    id: 'go',
    name: 'Go app',
    group: 'Compiled',
    desc: 'go.mod and main.go',
    main: 'main.go',
    run: 'go run .',
    files: {
      'go.mod': `module example.com/my-project

go 1.22
`,
      'main.go': `package main

import "fmt"

func greet(name string) string {
\treturn "Hello, " + name + "!"
}

func main() {
\tfmt.Println(greet("Pocket Code"))
}
`
    }
  },
  {
    id: 'sql',
    name: 'SQL database',
    group: 'Data',
    desc: 'Schema, sample rows and a query file',
    main: 'schema.sql',
    run: 'sqlite3 app.db < schema.sql\nsqlite3 app.db < queries.sql',
    files: {
      'schema.sql': `CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE
);

INSERT INTO users (name, email) VALUES
  ('Ada', 'ada@example.com'),
  ('Linus', 'linus@example.com');
`,
      'queries.sql': `SELECT id, name, email
FROM users
ORDER BY name;
`
    }
  },
  {
    id: 'markdown',
    name: 'Markdown notes',
    group: 'Data',
    desc: 'A Markdown notebook with headings and checklists',
    main: 'notes.md',
    run: 'Open notes.md and start writing.',
    files: {
      'notes.md': `# Notes

## Today
- [ ] First task
- [ ] Second task

## Ideas
- 

## Links
- 
`
    }
  },
  {
    id: 'json',
    name: 'JSON data',
    group: 'Data',
    desc: 'A sample nested JSON document',
    main: 'data.json',
    run: 'Open data.json and edit the values.',
    files: {
      'data.json': `{
  "app": "Pocket Code",
  "version": 1,
  "features": ["editor", "search", "projects"],
  "settings": {
    "theme": "dark",
    "fontSize": 14
  }
}
`
    }
  },
  {
    id: 'yaml',
    name: 'YAML config',
    group: 'Data',
    desc: 'A sample application configuration',
    main: 'config.yml',
    run: 'Open config.yml and edit the values.',
    files: {
      'config.yml': `app:
  name: Pocket Code
  version: 1

editor:
  theme: dark
  fontSize: 14
  wordWrap: false

features:
  - search
  - replace
  - projects
`
    }
  },
  {
    id: 'xml',
    name: 'XML document',
    group: 'Data',
    desc: 'A sample XML file with nested elements',
    main: 'document.xml',
    run: 'Open document.xml and edit the elements.',
    files: {
      'document.xml': `<?xml version="1.0" encoding="UTF-8"?>
<project>
  <name>Pocket Code</name>
  <language>XML</language>
  <items>
    <item id="1">Read</item>
    <item id="2">Write</item>
  </items>
</project>
`
    }
  },
  {
    id: 'text',
    name: 'Plain text',
    group: 'Data',
    desc: 'A simple notes.txt file',
    main: 'notes.txt',
    run: 'Open notes.txt and start writing.',
    files: {
      'notes.txt': `Pocket Code notes

- 
`
    }
  }
];

const SUGGEST = {
  html: 'my-website',
  node: 'my-node-app',
  typescript: 'my-typescript-app',
  python: 'my-python-app',
  java: 'my-java-app',
  swing: 'my-swing-app',
  kotlin: 'my-kotlin-app',
  c: 'my-c-app',
  cpp: 'my-cpp-app',
  csharp: 'my-csharp-app',
  rust: 'my-rust-app',
  go: 'my-go-app',
  php: 'my-php-app',
  sql: 'my-database',
  markdown: 'my-notes',
  json: 'my-data',
  yaml: 'my-config',
  xml: 'my-document',
  text: 'my-notes'
};

export const suggestName = tpl => SUGGEST[tpl.id] || 'my-project';

// Adds a short README to every project unless the template already has one.
export function templateFiles(tpl, name) {
  const files = { ...tpl.files };
  if (!files['README.md']) {
    files['README.md'] = [
      '# ' + name,
      '',
      tpl.desc + '.',
      '',
      '## Build and run',
      '',
      tpl.run,
      ''
    ].join('\n');
  }
  return files;
}
