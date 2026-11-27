# Archeion

Product terminology for exploring a system's architecture and changes across repositories.

## Language

**Overseer**:
A person exploring and reviewing a system's architecture, such as an architect, reviewer, or developer. The role applies whether people, coding agents, or both change the system.

**System**:
The logical software system being explored as a whole, which can span multiple repositories.

**Capability**:
An identifiable behavior or responsibility provided by a part of the system.

**Trail**:
A saved architectural investigation containing a question, notes, and a sequence of map viewpoints.

**Knowledge folder**:
A repository's committed collection of small architecture descriptions and statements of intent.

**Graph**:
A generated snapshot of architecture knowledge and facts extracted from repositories, used as the basis for the map.

**Viewer**:
Atlas, the interface for exploring the generated graph from whole systems to individual modules.

**Module**:
A part that owns a cohesive responsibility and exposes an interface while hiding its implementation.

**Interface**:
The entry points and obligations a caller must understand to use a module correctly.
