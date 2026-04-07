// Temu订单统计插件 - 内容脚本

(function() {
    'use strict';

    // 显示Toast通知
    function showToast(message, type = 'info', duration = 3000) {
        // 移除已存在的toast
        const existingToast = document.querySelector('.temu-toast');
        if (existingToast) {
            document.body.removeChild(existingToast);
        }

        // 创建toast元素
        const toast = document.createElement('div');
        toast.className = 'temu-toast';
        
        // 根据类型设置颜色
        let bgColor = '#333';
        let icon = 'ℹ️';
        
        switch (type) {
            case 'success':
                bgColor = '#34C759';
                icon = '✅';
                break;
            case 'error':
                bgColor = '#FF3B30';
                icon = '❌';
                break;
            case 'warning':
                bgColor = '#FF9500';
                icon = '⚠️';
                break;
            default:
                bgColor = '#007AFF';
        }
        
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            min-width: 300px;
            max-width: 500px;
            padding: 16px 20px;
            background: ${bgColor};
            color: white;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            font-size: 14px;
            font-weight: 500;
            z-index: 100000;
            display: flex;
            align-items: center;
            gap: 12px;
            animation: slideIn 0.3s ease-out;
            cursor: pointer;
        `;
        
        toast.innerHTML = `<span style="font-size: 18px;">${icon}</span><span>${message}</span>`;
        
        // 添加动画样式
        if (!document.querySelector('#temu-toast-style')) {
            const style = document.createElement('style');
            style.id = 'temu-toast-style';
            style.textContent = `
                @keyframes slideIn {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOut {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // 点击立即关闭
        toast.onclick = () => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        };
        
        document.body.appendChild(toast);
        
        // 自动关闭
        setTimeout(() => {
            if (document.body.contains(toast)) {
                toast.style.animation = 'slideOut 0.3s ease-out';
                setTimeout(() => {
                    if (document.body.contains(toast)) {
                        document.body.removeChild(toast);
                    }
                }, 300);
            }
        }, duration);
    }

    // 等待页面加载完成
    function waitForElement(selector, callback, maxAttempts = 50) {
        let attempts = 0;
        const interval = setInterval(() => {
            const element = document.querySelector(selector);
            if (element) {
                clearInterval(interval);
                callback(element);
            } else if (attempts >= maxAttempts) {
                clearInterval(interval);
                console.log('未找到元素:', selector);
            }
            attempts++;
        }, 200);
    }

    // 添加"确认订单"按钮
    function addConfirmButton() {
        const fetchBtn = document.getElementById('btn-fetch-orders');
        if (!fetchBtn) {
            console.log('未找到"获取订单"按钮');
            return;
        }

        // 检查是否已经添加过
        if (document.getElementById('btn-confirm-order')) {
            return;
        }

        const confirmBtn = document.createElement('a');
        confirmBtn.id = 'btn-confirm-order';
        confirmBtn.className = 'btn btn-primary';
        confirmBtn.href = 'javascript:void(0)';
        confirmBtn.style.backgroundColor = '#FF6666';
        confirmBtn.style.color = 'white';
        confirmBtn.style.fontWeight = 'bold';
        confirmBtn.style.marginRight = '0';
        confirmBtn.style.border = 'none';
        confirmBtn.innerHTML = '<i class="fa fa-check"></i> <span>确认订单</span>';

        // 在"获取订单"按钮前插入
        fetchBtn.parentNode.insertBefore(confirmBtn, fetchBtn);

        // 绑定点击事件
        confirmBtn.addEventListener('click', handleConfirmOrder);

        console.log('确认订单按钮添加成功');
    }

    // 处理确认订单
    function handleConfirmOrder() {
        // 获取所有勾选的订单
        const checkedBoxes = document.querySelectorAll('.kv-row-checkbox:checked');
        if (checkedBoxes.length === 0) {
            showToast('请先勾选需要确认的订单!', 'warning');
            return;
        }

        const orders = [];
        let supplierName = '';

        // 遍历勾选的订单行
        checkedBoxes.forEach((checkbox, index) => {
            const row = checkbox.closest('tr');
            if (!row) return;

            // 提取内部货号 (从 data-col-seq="4" 的 .goods_sn)
            const goodsSnDiv = row.querySelector('td[data-col-seq="4"] .goods_sn');
            const goodsSn = goodsSnDiv ? goodsSnDiv.textContent.trim() : '';

            // 提取尺寸 (从 div.size)
            const sizeDiv = row.querySelector('td[data-col-seq="5"] .size');
            const size = sizeDiv ? sizeDiv.textContent.trim() : '';

            // 提取数量
            const quantityCell = row.querySelector('td[data-col-seq="6"]');
            const quantity = quantityCell ? parseInt(quantityCell.textContent.trim()) : 0;

            // 提取供应商 (从 data-col-seq="8" 的 div[title="供应商"])
            const supplierDiv = row.querySelector('td[data-col-seq="8"] div[title="供应商"]');
            if (supplierDiv && index === 0) {
                supplierName = supplierDiv.textContent.trim();
            }

            // 提取材质 (从 data-col-seq="7" 的 .text-gray)
            const materialDiv = row.querySelector('td[data-col-seq="7"] .text-gray');
            const materialText = materialDiv ? materialDiv.textContent.trim() : '';
            const material = extractMaterialType(materialText);

            orders.push({
                goodsSn: goodsSn,
                size: size,
                quantity: quantity,
                supplier: supplierName,
                material: material
            });
        });

        if (orders.length === 0) {
            showToast('未能提取到订单数据!', 'error');
            return;
        }

        // 计算价格
        const calculatedOrders = calculatePrices(orders);

        // 计算总面积和总金额
        let totalArea = 0;
        let totalAmount = 0;
        calculatedOrders.forEach(order => {
            totalArea += order.areaSqM;
            totalAmount += order.totalAmount;
        });

        // 构建订单详情数据
        const orderDetails = calculatedOrders.map((order, index) => ({
            goodsSn: order.goodsSn,
            index: index + 1,
            size: `${order.width}×${order.height}`,
            quantity: order.quantity,
            material: order.material,
            areaSqM: order.areaSqM,
            totalAmount: order.totalAmount,
            imageUrl: '' // 初始化为空，后面再填充
        }));

        // 从原始行中提取生产图片URL
        checkedBoxes.forEach((checkbox, index) => {
            const row = checkbox.closest('tr');
            if (row && orderDetails[index]) {
                const imageLinkDiv = row.querySelector('.image_url_link a');
                orderDetails[index].imageUrl = imageLinkDiv ? imageLinkDiv.getAttribute('href') : '';
            }
        });

        // 显示订单详情模态框
        showImageModal(supplierName, totalArea, totalAmount, orderDetails);
    }

    // 提取材质类型
    function extractMaterialType(text) {
        if (text.includes('天鹅绒')) return '天鹅绒';
        if (text.includes('硅藻泥')) return '硅藻泥';
        if (text.includes('仿羊绒')) return '仿羊绒';
        if (text.includes('钻石绒')) return '钻石绒';
        if (text.includes('圈绒')) return '圈绒';
        return '其他';
    }

    // 计算价格
    function calculatePrices(orders) {
        return orders.map(order => {
            const { size, quantity, material } = order;
            
            // 解析尺寸 (例如 "40x60", "50*80", "60×90")
            let width = 0;
            let height = 0;
            
            // 尝试匹配尺寸格式
            const sizePatterns = [
                /(\d+)x(\d+)/i,
                /(\d+)\*(\d+)/i,
                /(\d+)×(\d+)/i
            ];
            
            for (const pattern of sizePatterns) {
                const match = size.match(pattern);
                if (match) {
                    width = parseInt(match[1]);
                    height = parseInt(match[2]);
                    break;
                }
            }

            // 判断是否为异形
            const isIrregular = size.includes('异形') || size.includes('不规则');

            // 确定单价
            let basePrice = 0;
            switch (material) {
                case '天鹅绒':
                    basePrice = isIrregular ? 25.6 : 23;
                    break;
                case '硅藻泥':
                case '仿羊绒':
                    basePrice = isIrregular ? 26.6 : 24;
                    break;
                case '钻石绒':
                    basePrice = isIrregular ? 25.6 : 23;
                    break;
                case '圈绒':
                    basePrice = isIrregular ? 25.6 : 23;
                    break;
                default:
                    basePrice = isIrregular ? 25.6 : 23;
            }

            // 计算面积(平方米)
            const areaSqCm = width * height;
            const areaSqM = (areaSqCm * quantity) / 10000;

            // 计算总金额
            const totalAmount = areaSqM * basePrice;
            const roundedAmount = Math.round(totalAmount * 100) / 100;

            return {
                ...order,
                width,
                height,
                isIrregular,
                basePrice,
                areaSqM: Math.round(areaSqM * 100) / 100,
                totalAmount: roundedAmount
            };
        });
    }


    // 显示订单详情模态框
    function showImageModal(supplierName, totalArea, totalAmount, orderDetails) {
        // 生成订单时间
        const now = new Date();
        const orderTime = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        // 创建模态框
        const modal = document.createElement('div');
        modal.id = 'temu-order-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        const modalContent = document.createElement('div');
        modalContent.style.cssText = `
            background: white;
            padding: 30px;
            border-radius: 12px;
            max-width: 95%;
            max-height: 95%;
            overflow: auto;
            position: relative;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        `;

        // 创建订单明细表格区域（包含标题、客户昵称、订单时间、表格、单价说明）
        const detailSection = document.createElement('div');
        detailSection.id = 'order-detail-section';
        detailSection.style.cssText = `
            margin-bottom: 25px;
            border: 2px solid #FF6666;
            border-radius: 8px;
            overflow: hidden;
            background: white;
        `;

        // 第一行：标题 - 居中展示
        const titleRow = document.createElement('div');
        titleRow.style.cssText = `
            padding: 12px 20px;
            background: #FF6666;
            color: white;
            font-size: 18px;
            font-weight: bold;
            text-align: center;
        `;
        titleRow.textContent = '坏坏｜TEMU 实战营订单明细';
        detailSection.appendChild(titleRow);

        // 第二行：客户昵称和订单时间
        const infoSection = document.createElement('div');
        infoSection.id = 'order-info-section';
        infoSection.style.cssText = `
            padding: 15px 20px;
            background: #FFF5F5;
            border-bottom: 2px solid #FF6666;
            display: flex;
            justify-content: space-between;
            align-items: center;
        `;

        const customerInfo = document.createElement('div');
        customerInfo.style.cssText = 'font-size: 16px; font-weight: bold; color: #333;';
        customerInfo.innerHTML = `<span style="color: #666;">客户昵称：</span>${supplierName}`;
        infoSection.appendChild(customerInfo);

        const timeInfo = document.createElement('div');
        timeInfo.style.cssText = 'font-size: 14px; color: #666;';
        timeInfo.innerHTML = `<span style="color: #666;">订单时间：</span>${orderTime}`;
        infoSection.appendChild(timeInfo);

        detailSection.appendChild(infoSection);

        const tableContainer = document.createElement('div');
        tableContainer.style.cssText = `
            overflow-x: auto;
        `;

        const table = document.createElement('table');
        table.style.cssText = `
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
        `;

        // 表头
        const thead = document.createElement('thead');
        thead.style.cssText = `
            background: #FFE6E6;
            position: sticky;
            top: 0;
            z-index: 1;
        `;
        
        const headerRow = document.createElement('tr');
        const headers = ['货号', '尺寸', '数量', '材质', '面积(㎡)', '金额', '生产图片'];
        headers.forEach(headerText => {
            const th = document.createElement('th');
            th.textContent = headerText;
            th.style.cssText = `
                padding: 12px 8px;
                text-align: center;
                border-bottom: 2px solid #FF6666;
                border-right: 1px solid #FFE6E6;
                font-weight: bold;
                color: #333;
                min-width: 80px;
            `;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // 表体
        const tbody = document.createElement('tbody');
        orderDetails.forEach(detail => {
            const tr = document.createElement('tr');
            tr.style.cssText = `
                border-bottom: 1px solid #E5E5EA;
            `;

            // 货号
            const tdGoodsSn = document.createElement('td');
            tdGoodsSn.textContent = detail.goodsSn;
            tdGoodsSn.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdGoodsSn);

            // 尺寸
            const tdSize = document.createElement('td');
            tdSize.textContent = detail.size;
            tdSize.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdSize);

            // 数量
            const tdQuantity = document.createElement('td');
            tdQuantity.textContent = detail.quantity;
            tdQuantity.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdQuantity);

            // 材质
            const tdMaterial = document.createElement('td');
            tdMaterial.textContent = detail.material;
            tdMaterial.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdMaterial);

            // 面积
            const tdArea = document.createElement('td');
            tdArea.textContent = detail.areaSqM.toFixed(2);
            tdArea.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdArea);

            // 金额
            const tdAmount = document.createElement('td');
            tdAmount.textContent = detail.totalAmount.toFixed(2);
            tdAmount.style.cssText = 'padding: 10px 8px; text-align: center; border-right: 1px solid #E5E5EA;';
            tr.appendChild(tdAmount);

            // 生产图片
            const tdImage = document.createElement('td');
            tdImage.style.cssText = 'padding: 10px 8px; text-align: center;';
            
            if (detail.imageUrl) {
                const img = document.createElement('img');
                img.src = detail.imageUrl;
                img.style.cssText = `
                    max-width: 80px;
                    max-height: 80px;
                    object-fit: contain;
                    border: 1px solid #E5E5EA;
                    border-radius: 4px;
                    cursor: pointer;
                `;
                img.onclick = () => {
                    // 点击图片放大
                    const imgModal = document.createElement('div');
                    imgModal.style.cssText = `
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        background: rgba(0, 0, 0, 0.8);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 20000;
                        cursor: pointer;
                    `;
                    const bigImg = document.createElement('img');
                    bigImg.src = detail.imageUrl;
                    bigImg.style.cssText = `
                        max-width: 90%;
                        max-height: 90%;
                        object-fit: contain;
                    `;
                    imgModal.appendChild(bigImg);
                    imgModal.onclick = () => {
                        document.body.removeChild(imgModal);
                    };
                    document.body.appendChild(imgModal);
                };
                tdImage.appendChild(img);
            } else {
                tdImage.textContent = '-';
                tdImage.style.color = '#999';
            }
            tr.appendChild(tdImage);

            tbody.appendChild(tr);
        });

        // 添加合计行 - 使用colspan实现3列布局
        const totalRow = document.createElement('tr');
        totalRow.style.cssText = 'background: #FFF5F5; border-top: 3px solid #FF6666; border-bottom: 2px solid #FF6666;';
        
        // 第一列：合计标签（宽度与序号列相同）
        const tdTotalLabel = document.createElement('td');
        tdTotalLabel.textContent = '合计';
        tdTotalLabel.style.cssText = 'padding: 12px 8px; text-align: center; font-weight: bold; color: #FF6666; border-right: 2px solid #FF6666;';
        totalRow.appendChild(tdTotalLabel);

        // 第二列：总面积（合并5列：尺寸、数量、材质、面积、金额列）
        const tdTotalArea = document.createElement('td');
        tdTotalArea.textContent = `总面积：${totalArea.toFixed(2)} ㎡`;
        tdTotalArea.setAttribute('colspan', '5');
        tdTotalArea.style.cssText = 'padding: 12px 8px; text-align: center; font-weight: bold; color: #FF6666; border-right: 2px solid #FF6666;';
        totalRow.appendChild(tdTotalArea);

        // 第三列：总金额（生产图片列）
        const tdTotalAmount = document.createElement('td');
        tdTotalAmount.textContent = `总金额：${totalAmount.toFixed(2)} 元`;
        tdTotalAmount.style.cssText = 'padding: 12px 8px; text-align: center; font-weight: bold; color: #FF6666;';
        totalRow.appendChild(tdTotalAmount);

        tbody.appendChild(totalRow);
        table.appendChild(tbody);
        tableContainer.appendChild(table);
        detailSection.appendChild(tableContainer);

        // 单价说明区域
        const priceNoteSection = document.createElement('div');
        priceNoteSection.style.cssText = `
            padding: 15px 20px;
            background: #FFF5F5;
            border-top: 2px solid #FF6666;
            font-size: 13px;
            color: #666;
            line-height: 1.8;
        `;

        const priceNoteTitle = document.createElement('div');
        priceNoteTitle.style.cssText = 'font-weight: bold; color: #FF6666; margin-bottom: 8px; font-size: 14px;';
        priceNoteTitle.textContent = '价格说明：';
        priceNoteSection.appendChild(priceNoteTitle);

        const priceNoteContent = document.createElement('div');
        priceNoteContent.innerHTML = `
            • 天鹅绒材质：矩形 23 元/㎡（含运费），异形 25.6 元/㎡（含运费）<br>
            • 硅藻泥/仿羊绒材质：矩形 24 元/㎡（含运费），异形 26.6 元/㎡（含运费）<br>
            • 其他材质按天鹅绒价格计算<br>
            • 异形地毯按长×宽（厘米）换算为面积计价<br>
            • 最终计算金额保留两位小数，第三位四舍五入
        `;
        priceNoteSection.appendChild(priceNoteContent);
        detailSection.appendChild(priceNoteSection);

        const buttonGroup = document.createElement('div');
        buttonGroup.style.cssText = `
            margin-top: 25px;
            text-align: center;
            display: flex;
            justify-content: center;
            gap: 15px;
            flex-wrap: wrap;
        `;

        const accountBtn = document.createElement('button');
        accountBtn.textContent = '记账';
        accountBtn.style.cssText = `
            padding: 10px 30px;
            background: #34C759;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
        `;
        accountBtn.onclick = async () => {
            // 记账功能 - 发送到后端API
            const timestamp = new Date().getTime();
            const orderCount = 1;
            const costDifference = 1.4;
            
            console.log('====== 记账信息 ======');
            console.log('出单日期(时间戳):', timestamp);
            console.log('微信昵称(客户昵称):', supplierName);
            console.log('面积(总面积, 保留两位小数):', parseFloat(totalArea.toFixed(2)));
            console.log('订单数量(固定值为1):', orderCount);
            console.log('价格(总金额, 保留两位小数):', parseFloat(totalAmount.toFixed(2)));
            console.log('成本差价(固定值 1.4):', costDifference);
            console.log('====================');
            
            // 禁用按钮，防止重复点击
            accountBtn.disabled = true;
            accountBtn.textContent = '记账中...';
            
            try {
                // 构建请求数据
                const requestData = {
                    workflow_id: "7590945416390066191",
                    parameters: {
                        data: JSON.stringify([{
                            fields: {
                                "出单日期": timestamp,
                                "微信昵称": supplierName,
                                "面积": parseFloat(totalArea.toFixed(2)),
                                "订单数量": orderCount,
                                "价格": parseFloat(totalAmount.toFixed(2)),
                                "成本差价": costDifference
                            }
                        }]),
                        type: "实战营"
                    }
                };
                
                // 发送POST请求到后端API
                const response = await fetch('https://api.coze.cn/v1/workflow/run', {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer sat_bWQlSZuwFsnWGZqJmdR5F8RdklWegJJrFRq36ZfruWryh8erEujvxHuWuePR3hp6',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(requestData)
                });
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                const result = await response.json();
                
                console.log('后端返回结果:', result);
                
                if (result.code === 0) {
                    showToast('记账成功！', 'success');
                    // 记账成功后，按钮状态改为"已记账"并禁用
                    accountBtn.disabled = true;
                    accountBtn.textContent = '已记账';
                    accountBtn.style.background = '#999';
                } else {
                    showToast('记账失败：' + (result.msg || '未知错误'), 'error');
                    // 记账失败，恢复按钮状态
                    accountBtn.disabled = false;
                    accountBtn.textContent = '记账';
                }
            } catch (error) {
                console.error('记账请求失败:', error);
                showToast('记账请求失败，请检查网络连接或联系管理员！', 'error');
                // 请求失败，恢复按钮状态
                accountBtn.disabled = false;
                accountBtn.textContent = '记账';
            }
        };

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '关闭';
        closeBtn.style.cssText = `
            padding: 10px 30px;
            background: #666;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        `;
        closeBtn.onclick = () => {
            document.body.removeChild(modal);
        };

        buttonGroup.appendChild(accountBtn);
        buttonGroup.appendChild(closeBtn);
        modalContent.appendChild(detailSection);
        modalContent.appendChild(buttonGroup);
        modal.appendChild(modalContent);

        // 点击模态框外部关闭
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };

        document.body.appendChild(modal);
    }

    // 添加"生产图片"列到表格 - 已移除此功能,改为在模态框中显示
    // function addProductionImageColumn() { ... }
    // function addProductionImageCell(row) { ... }

    // 初始化
    function init() {
        console.log('Temu订单统计插件初始化中...');
        waitForElement('#btn-fetch-orders', () => {
            addConfirmButton();
        });
        // 不再自动添加生产图片列到列表表格
    }

    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();


// ========== 新增：temu agentseller 页面记账功能 ==========
(function() {
    'use strict';

    // 判断是否是temu agentseller页面
    if (!window.location.hostname.includes('agentseller.temu.com')) {
        return;
    }

    // 显示Toast通知
    function showToastTemu(message, type = 'info', duration = 3000) {
        const existingToast = document.querySelector('.temu-toast');
        if (existingToast) {
            document.body.removeChild(existingToast);
        }

        const toast = document.createElement('div');
        toast.className = 'temu-toast';

        let bgColor = '#333';
        let icon = 'ℹ️';

        switch (type) {
            case 'success':
                bgColor = '#34C759';
                icon = '✅';
                break;
            case 'error':
                bgColor = '#FF3B30';
                icon = '❌';
                break;
            case 'warning':
                bgColor = '#FF9500';
                icon = '⚠️';
                break;
            default:
                bgColor = '#007AFF';
        }

        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            min-width: 300px;
            max-width: 500px;
            padding: 16px 20px;
            background: ${bgColor};
            color: white;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            font-size: 14px;
            font-weight: 500;
            z-index: 100000;
            display: flex;
            align-items: center;
            gap: 12px;
            animation: slideIn 0.3s ease-out;
            cursor: pointer;
        `;

        toast.innerHTML = `<span style="font-size: 18px;">${icon}</span><span>${message}</span>`;

        if (!document.querySelector('#temu-toast-style')) {
            const style = document.createElement('style');
            style.id = 'temu-toast-style';
            style.textContent = `
                @keyframes slideIn {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOut {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        toast.onclick = () => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        };

        document.body.appendChild(toast);

        setTimeout(() => {
            if (document.body.contains(toast)) {
                toast.style.animation = 'slideOut 0.3s ease-out';
                setTimeout(() => {
                    if (document.body.contains(toast)) {
                        document.body.removeChild(toast);
                    }
                }, 300);
            }
        }, duration);
    }

    // 等待页面加载完成添加按钮
    function waitForAddBookkeepingButton() {
        let attempts = 0;
        const maxAttempts = 60; // 最多等待30秒
        const interval = setInterval(() => {
            attempts++;
            // 尝试多个选择器找按钮容器
            let buttonContainer = document.querySelector('.urgency-stock-order-mgt_handleCnt__VFjFC');
            if (!buttonContainer) {
                buttonContainer = document.querySelector('[class*="urgency-stock-order-mgt_handleCnt"]');
            }
            if (!buttonContainer) {
                // 回退方案：找包含"批量创建备货单"按钮的容器
                const batchBtn = Array.from(document.querySelectorAll('button')).find(btn => btn.textContent.includes('批量创建备货单'));
                if (batchBtn) {
                    buttonContainer = batchBtn.parentNode;
                }
            }
            if (buttonContainer) {
                clearInterval(interval);
                addBookkeepingButton(buttonContainer);
                console.log('Temu记账按钮添加成功');
                return;
            }
            if (attempts >= maxAttempts) {
                clearInterval(interval);
                console.log('等待按钮容器超时，页面可能未加载完成');
            }
        }, 500);
    }

    // 添加记账按钮
    function addBookkeepingButton(container) {
        if (document.getElementById('temu-batch-bookkeeping-btn')) {
            return;
        }

        const bookkeepingBtn = document.createElement('button');
        bookkeepingBtn.id = 'temu-batch-bookkeeping-btn';
        bookkeepingBtn.textContent = '记账';
        bookkeepingBtn.style.cssText = `
            padding: 0 12px;
            height: 32px;
            margin-left: 12px;
            background: #0071f3;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
        `;

        bookkeepingBtn.addEventListener('click', handleBookkeeping);
        container.appendChild(bookkeepingBtn);

        console.log('Temu记账按钮添加成功');
    }

    // 处理记账
    async function handleBookkeeping() {
        // 获取所有勾选的订单
        const checkedBoxes = document.querySelectorAll('.CBX_input_5-120-1[type="checkbox"]:checked');
        if (checkedBoxes.length === 0) {
            showToastTemu('请先勾选需要记账的订单!', 'warning');
            return;
        }

        // 禁用按钮防止重复点击
        const btn = document.getElementById('temu-batch-bookkeeping-btn');
        btn.disabled = true;
        btn.textContent = '记账中...';

        try {
            let successCount = 0;
            let failCount = 0;

            // 提取店铺名称 - 需要从页面提取
            const shopName = extractShopName();
            if (!shopName) {
                showToastTemu('未能从页面提取到店铺名称，请确认!', 'error');
                btn.disabled = false;
                btn.textContent = '记账';
                return;
            }

            // 遍历每个勾选的订单
            for (const checkbox of checkedBoxes) {
                const orderData = extractOrderData(checkbox);
                if (!orderData) {
                    failCount++;
                    continue;
                }

                // 调用API记账
                const result = await submitBookkeeping(orderData, shopName);
                if (result.success) {
                    successCount++;
                } else {
                    failCount++;
                    console.error('记账失败:', orderData, result.error);
                }
            }

            // 完成后显示结果
            if (failCount === 0) {
                showToastTemu(`记账完成！成功 ${successCount} 条`, 'success');
                btn.textContent = '已完成';
                btn.style.background = '#999';
            } else {
                showToastTemu(`记账完成：成功 ${successCount} 条，失败 ${failCount} 条`, failCount === checkedBoxes.length ? 'error' : 'warning');
                btn.disabled = false;
                btn.textContent = '记账';
            }
        } catch (error) {
            console.error('记账异常:', error);
            showToastTemu('记账异常：' + error.message, 'error');
            btn.disabled = false;
            btn.textContent = '记账';
        }
    }

    // 从页面提取店铺名称
    function extractShopName() {
        // 使用用户提供的XPath: //span[@data-testid="beast-core-ellipsis"]/span/text()
        const xpathResult = document.evaluate(
            '//span[@data-testid="beast-core-ellipsis"]/span',
            document,
            null,
            XPathResult.FIRST_ORDERED_NODE_TYPE,
            null
        );
        const node = xpathResult.singleNodeValue;
        if (node && node.textContent && node.textContent.trim()) {
            return node.textContent.trim();
        }
        return '';
    }

    // 提取单个订单数据
    function extractOrderData(checkbox) {
        // 找到对应的tr - 由于rowspan，勾选框在第一行
        const tr = checkbox.closest('tr');
        if (!tr) return null;

        // SKU信息列在第五列（索引从0开始是勾选框，1备货单号，2商品信息，3状态，4SKU信息）
        const skuTd = tr.querySelectorAll('td')[4];
        if (!skuTd) return null;

        // SKU属性格式："...SKU 货号：qrs8337294-/40*60cm"
        // 提取货号："SKU 货号：" 之后，"-/" 之前的内容
        let goodsSn = '';
        const skuText = skuTd.textContent || '';
        // 匹配 "SKU 货号：xxx-/" → 提取xxx
        const goodsSnMatch = skuText.match(/SKU\s*货号[:：]\s*([^-]+)-\//);
        if (goodsSnMatch) {
            goodsSn = goodsSnMatch[1].trim();
        } else {
            // 回退方案：尝试匹配 xxx-/ → 提取xxx（货号前可能没有SKU 货号：前缀）
            const fallbackMatch = skuText.match(/([a-zA-Z0-9]+)-\//);
            if (fallbackMatch) {
                goodsSn = fallbackMatch[1].trim();
            } else {
                // 回退方案：尝试从商品信息列提取
                const productInfoTd = tr.querySelectorAll('td')[2];
                if (productInfoTd) {
                    const fallbackMatch2 = productInfoTd.textContent.match(/货号[:：]\s*([^\s]+)/);
                    if (fallbackMatch2) {
                        goodsSn = fallbackMatch2[1];
                    }
                }
            }
        }

        // 提取高和宽 - SKU属性格式："货号-/高*宽cm"
        let height = 0;
        let width = 0;

        // 匹配 高*宽cm 格式，例如 "货号-/40*60cm"
        const sizeMatch = skuText.match(/-\/(\d+)\*(\d+)cm/);
        if (sizeMatch) {
            // 格式 货号-/高*宽cm → 第一个捕获组是高，第二个是宽
            height = parseInt(sizeMatch[1], 10);
            width = parseInt(sizeMatch[2], 10);
        } else {
            // 尝试其他格式匹配
            const altMatch = skuText.match(/(\d+)\*(\d+)cm/);
            if (altMatch) {
                height = parseInt(altMatch[1], 10);
                width = parseInt(altMatch[2], 10);
            } else {
                const altMatch2 = skuText.match(/(\d+)[x*](\d+)/);
                if (altMatch2) {
                    height = parseInt(altMatch2[1], 10);
                    width = parseInt(altMatch2[2], 10);
                }
            }
        }

        // 提取备货件数 - 第七列（索引6）
        const quantityTd = tr.querySelectorAll('td')[6];
        let quantity = 0;
        if (quantityTd) {
            const qtyText = quantityTd.textContent.trim();
            const qtyMatch = qtyText.match(/\d+/);
            if (qtyMatch) {
                quantity = parseInt(qtyMatch[0], 10);
            }
        }

        // 提取售价 - 第六列（索引5）
        const priceTd = tr.querySelectorAll('td')[5];
        let price = 0;
        if (priceTd) {
            const priceText = priceTd.textContent.replace('¥', '').trim();
            const priceMatch = priceText.match(/[\d.]+/);
            if (priceMatch) {
                price = parseFloat(priceMatch[0]);
            }
        }

        // 提取备货单创建时间 - 第八列（索引8）
        const createTimeTd = tr.querySelectorAll('td')[8];
        let createTime = 0;
        if (createTimeTd) {
            const timeText = createTimeTd.textContent.trim();
            // 解析 YYYY-MM-DD HH:mm:ss
            const date = new Date(timeText);
            if (!isNaN(date.getTime())) {
                createTime = date.getTime();
            } else {
                // 使用当前时间
                createTime = new Date().getTime();
            }
        } else {
            createTime = new Date().getTime();
        }

        return {
            goodsSn,
            height,
            width,
            quantity,
            price,
            createTime
        };
    }

    // 提交记账到API
    async function submitBookkeeping(orderData, shopName) {
        const timestamp = orderData.createTime || new Date().getTime();

        const requestData = {
            workflow_id: "7590945416390066191",
            parameters: {
                data: JSON.stringify([{
                    fields: {
                        "货号": orderData.goodsSn,
                        "高": orderData.height,
                        "宽": orderData.width,
                        "订单数量": orderData.quantity,
                        "售价": orderData.price,
                        "店铺": shopName,
                        "成本差价": 1.4,
                        "出单日期": timestamp
                    }
                }]),
                "type": "个人店铺"
            }
        };

        try {
            const response = await fetch('https://api.coze.cn/v1/workflow/run', {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer sat_bWQlSZuwFsnWGZqJmdR5F8RdklWegJJrFRq36ZfruWryh8erEujvxHuWuePR3hp6',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            if (result.code === 0) {
                return { success: true };
            } else {
                return { success: false, error: result.msg || '未知错误' };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // 初始化
    function initTemu() {
        console.log('Temu agentseller记账功能初始化...');
        waitForAddBookkeepingButton();
    }

    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTemu);
    } else {
        initTemu();
    }

})();

