(() => {
  const card = document.querySelector("#greeting-card");
  const frontCard = document.querySelector("#front-card");
  const backCard = document.querySelector("#back-card");
  const controls = document.querySelector("#sheep-form");
  const input = document.querySelector("#sheep-name");
  const addButton = document.querySelector("#add-sheep");
  const resetButton = document.querySelector("#reset-sheep");
  const saveButton = document.querySelector("#save-card");
  const sheepBox = document.querySelector("#sheep-box");
  const status = document.querySelector("#status-message");
  const hint = document.querySelector("#card-hint");
  const sheep = [];
  const maximumSheep = 3;

  const countCharacters = (value) => {
    if (typeof Intl.Segmenter === "function") {
      return [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(value)].length;
    }
    return Array.from(value).length;
  };

  const setFlipped = (flipped) => {
    card.classList.toggle("is-flipped", flipped);
    frontCard.inert = flipped;
    backCard.inert = !flipped;
    controls.hidden = !flipped;
    hint.classList.toggle("is-hidden", flipped);
    if (flipped) {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        window.setTimeout(() => input.focus(), 450);
      }
    } else {
      frontCard.focus();
    }
  };

  const getPosition = (index, count) => {
    const layouts = {
      1: [{ x: 50, tilt: -2 }],
      2: [{ x: 37, tilt: -5 }, { x: 63, tilt: 4 }],
      3: [{ x: 25, tilt: -6 }, { x: 50, tilt: 2 }, { x: 75, tilt: 6 }],
    };
    return layouts[count][index];
  };

  const makeSheep = (name, index, count) => {
    const position = getPosition(index, count);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sheep";
    button.style.left = `${position.x}%`;
    button.style.setProperty("--tilt", `${position.tilt}deg`);
    button.setAttribute("aria-label", `${name} 양 삭제하기`);
    button.title = `${name} 양을 눌러 상자에서 꺼내기`;

    const image = document.createElement("img");
    image.src = "sheep.png";
    image.alt = "";
    image.draggable = false;
    button.append(image);

    const label = document.createElement("span");
    label.className = "sheep-name";
    label.textContent = name;
    button.append(label);

    button.addEventListener("click", (event) => {
      event.stopPropagation();
      sheep.splice(index, 1);
      renderSheep();
      input.focus();
    });
    return button;
  };

  const updateAvailability = () => {
    const isFull = sheep.length >= maximumSheep;
    input.disabled = isFull;
    addButton.disabled = isFull;
    status.textContent = isFull ? "상자가 꽉 찼어요!" : "상자에 양을 담아보세요.";
    status.classList.toggle("is-full", isFull);
  };

  const renderSheep = () => {
    sheepBox.replaceChildren();
    sheep.forEach((name, index) => {
      sheepBox.append(makeSheep(name, index, sheep.length));
    });
    updateAvailability();
  };

  frontCard.addEventListener("click", () => setFlipped(true));
  backCard.addEventListener("click", () => setFlipped(false));

  controls.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      status.textContent = "양의 이름을 먼저 적어주세요.";
      input.focus();
      return;
    }
    if (countCharacters(name) > 10) {
      status.textContent = "이름은 한글 기준 10자 이내로 적어주세요.";
      input.focus();
      return;
    }
    if (sheep.length >= maximumSheep) {
      updateAvailability();
      return;
    }

    sheep.push(name);
    input.value = "";
    renderSheep();
    if (sheep.length < maximumSheep) input.focus();
  });

  resetButton.addEventListener("click", () => {
    sheep.length = 0;
    input.value = "";
    renderSheep();
    input.focus();
  });

  const loadImage = (src) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${src}`));
    image.src = src;
  });

  const canvasToBlob = (canvas) => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("PNG 이미지 데이터를 만들지 못했습니다."));
      }
    }, "image/png");
  });

  saveButton.addEventListener("click", async () => {
    saveButton.disabled = true;
    status.textContent = "카드를 이미지로 만들고 있어요...";

    try {
      const [background, box, sheepImage] = await Promise.all([
        loadImage("background.png"),
        loadImage("box_inside.png"),
        loadImage("sheep.png"),
      ]);
      const canvas = document.createElement("canvas");
      canvas.width = 1133;
      canvas.height = 683;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("PNG 저장용 캔버스를 만들지 못했습니다.");

      context.drawImage(background, 0, 0, canvas.width, canvas.height);
      context.drawImage(box, 0, 0, canvas.width, canvas.height);
      const boxLeft = canvas.width * 0.18;
      const boxTop = canvas.height * 0.265;
      const boxWidth = canvas.width * 0.64;
      const sheepWidth = boxWidth * 0.29;
      const sheepHeight = sheepWidth * (182 / 222);
      const centerY = boxTop + canvas.height * 0.47 * 0.5;

      sheep.forEach((name, index) => {
        const position = getPosition(index, sheep.length);
        const centerX = boxLeft + boxWidth * (position.x / 100);
        context.save();
        context.translate(centerX, centerY);
        context.rotate((position.tilt * Math.PI) / 180);
        context.drawImage(sheepImage, -sheepWidth / 2, -sheepHeight / 2, sheepWidth, sheepHeight);

        context.font = "700 22px 'Nanum Myeongjo', 'Batang', serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "#293b62";
        context.shadowColor = "#fffde3";
        context.shadowBlur = 5;
        context.fillText(name, 0, -10, sheepWidth * 0.7);
        context.restore();
      });

      const blob = await canvasToBlob(canvas);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = "당신의_양_2027.png";
      link.href = objectUrl;
      link.style.display = "none";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      status.textContent = "PNG 저장을 요청했어요. 브라우저의 다운로드 항목을 확인해주세요.";
    } catch (error) {
      console.error("카드 이미지 저장에 실패했습니다.", error);
      status.textContent = "카드를 저장하지 못했어요. 다시 시도해주세요.";
    } finally {
      saveButton.disabled = false;
    }
  });

  updateAvailability();
})();
