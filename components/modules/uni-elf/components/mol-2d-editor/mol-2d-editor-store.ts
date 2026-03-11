'use client'

class GlobalMol2dStore {
  private ocl: unknown

  private redoStack: unknown[] = []

  setOcl(ocl: unknown) {
    this.ocl = ocl
  }

  getOcl() {
    return this.ocl
  }

  pushRedo(value: unknown) {
    this.redoStack.push(value)
  }

  popRedo() {
    return this.redoStack.pop()
  }

  clearRedo() {
    this.redoStack = []
  }
}

export const globalMol2dStore = new GlobalMol2dStore()

