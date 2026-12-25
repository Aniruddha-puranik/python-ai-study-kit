# Course outline: Python to AI, job ready

Reader: a complete beginner, often in India, often on a phone. Plain English (reading age about 13). Python 3.14, modern tools (uv, ruff, pytest).
Running example across the course: **Chai Corner**, a small tea stall run by **Meera**, which grows into an app with an AI helper. Each unit's hook and at least one example move that story on.

| n | id | stage | title | must cover |
|---|---|---|---|---|
| 1 | start | 1 Basics | Meet Python | what a program is, how Python runs a file, install (python.org, VS Code, uv), REPL vs file, print, comments, reading a first error |
| 2 | variables | 1 | Variables and types | names as labels, int float str bool None, f-strings, string methods, slicing basics, converting types, input() |
| 3 | decisions-loops | 1 | Decisions and loops | comparison, and/or/not, truthiness, if/elif/else, match briefly, for, range, while, break/continue, enumerate |
| 4 | functions | 1 | Functions | def, parameters, return vs print, defaults, keyword args, scope, *args/**kwargs, docstrings, mutable default trap |
| 5 | collections | 1 | Lists, dicts, sets, tuples | when to use which, methods, slicing, nesting, looping dicts, mutability and copies, sorting with key |
| 6 | files-errors | 1 | Files, errors, debugging | pathlib, with open, csv, json, try/except/else/finally, raise, reading a traceback, breakpoint(), logging basics |
| 7 | project-git | 2 Real developer | Projects, packages and Git | import, modules, uv init/add/run, pyproject.toml, virtual environments, .env secrets, git commit/branch/PR, GitHub |
| 8 | oop | 2 | Classes and objects | class, __init__, self, methods, inheritance vs composition, dunder methods, @property, dataclasses, when not to use a class |
| 9 | pythonic | 2 | Pythonic power tools | comprehensions, generators/yield, lambda/map/key functions, decorators, context managers, itertools/functools, standard library gems |
| 10 | quality | 2 | Types, tests, clean code | type hints, mypy/pyright idea, pytest, fixtures, parametrize, mocking idea, ruff, small functions, code review |
| 11 | dsa | 2 | Problem solving and Big O | Big O, hash map pattern, two pointers, sliding window, stack/queue (deque), recursion, binary search, sorting, how to talk in a coding round |
| 12 | sql | 3 Backend and data | SQL and databases | tables, SELECT/WHERE/GROUP BY/JOIN, keys, indexes, transactions, sqlite3 from Python, SQL injection, PostgreSQL and SQLAlchemy idea |
| 13 | apis | 3 | The web and APIs | client/server, HTTP methods and status codes, JSON, httpx, headers and API keys, pagination, retries and timeouts, REST design |
| 14 | fastapi | 3 | Build an API with FastAPI | routes, path/query/body, Pydantic models, validation errors, dependency injection, database, auth idea (JWT), TestClient, auto docs |
| 15 | async | 3 | Async and concurrency | I/O bound vs CPU bound, async/await, gather/TaskGroup, threads, processes, GIL and free-threaded build, common mistakes |
| 16 | pandas | 3 | Working with data | NumPy idea, DataFrame, read_csv, filter, clean missing values, groupby, merge, plotting idea, Polars mention |
| 17 | ship | 3 | Docker, CI and going live | image vs container, Dockerfile, compose, env vars, GitHub Actions, deploy options, logs and health checks |
| 18 | ml | 4 AI engineer | Machine learning basics | what learning from data means, features/labels, train/test split, scikit-learn fit/predict, metrics (accuracy, precision, recall), overfitting, neural nets in one picture |
| 19 | llm | 4 | How LLMs work and calling one | tokens, next-token prediction, context window, hallucination, embeddings idea, first API call, streaming, message roles, cost by tokens, keeping keys safe |
| 20 | prompts-tools | 4 | Prompts, structured output, tools | clear prompts, examples, structured output with schema/Pydantic, tool calling loop, handling bad output, prompt injection intro |
| 21 | rag | 4 | RAG: answer from your documents | why RAG, chunking, embeddings, cosine similarity, vector stores (pgvector, Chroma), retrieve then generate, citations, reranking and hybrid search |
| 22 | agents | 4 | AI agents and MCP | agent loop, tools, memory, stop limits, human approval, MCP servers and clients, multi-agent basics, when not to use an agent |
| 23 | evals | 4 | Evals, safety and AI coding tools | test sets for AI, code graders vs LLM judge, tracing, cost and latency, guardrails, prompt injection defence, working well with AI coding assistants and reviewing their code |
| 24 | hired | 5 Get hired | Capstone and getting hired | capstone (FastAPI + Postgres + RAG + agent + tests + Docker), README and portfolio, CV bullets, interview rounds, 30-day plan, keeping skills fresh |
