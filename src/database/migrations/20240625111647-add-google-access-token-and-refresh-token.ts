'use strict';

module.exports = {
    up: async (queryInterface: any, Sequelize: any) => {
        // Add designation column
        await queryInterface.addColumn('Users', 'googleAccessToken', {
            type: Sequelize.STRING,
            allowNull: true,
            defaultValue: '',
        });
        await queryInterface.addColumn('Users', 'googleRefreshToken', {
            type: Sequelize.STRING,
            allowNull: true,
            defaultValue: '',
        });
    },

    down: async (queryInterface: any, Sequelize: any) => {
        await queryInterface.removeColumn('Users', 'googleAccessToken');
        await queryInterface.removeColumn('Users', 'googleRefreshToken');
    },
};
